// Sitemap propio. Se arma al final del build leyendo el HTML generado, así cada URL
// lleva exactamente los mismos hreflang que su página (es, en, x-default) y su <lastmod>.
// - Páginas con noindex (como el 404) quedan fuera.
// - lastmod: la fecha de article:modified_time si la página la tiene (artículos del blog);
//   si no, la fecha del último commit de git. Sin git, se omite.
// Mantiene los mismos nombres de archivo que @astrojs/sitemap (sitemap-index.xml y
// sitemap-0.xml), que son los que ya están enviados a Search Console.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function gitDate() {
  try {
    return execSync('git log -1 --format=%cI', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().slice(0, 10) || null;
  } catch {
    return null;
  }
}

export default function sitemap() {
  let site;
  return {
    name: 'dany-sitemap',
    hooks: {
      'astro:config:done': ({ config }) => { site = config.site.replace(/\/$/, ''); },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const fallback = gitDate();
        const entries = new Map();
        for (const file of await htmlFiles(root)) {
          const html = await readFile(file, 'utf8');
          const head = html.slice(0, html.indexOf('</head>'));
          if (/<meta name="robots" content="[^"]*noindex/.test(head)) continue;
          const canonical = attr(head.match(/<link rel="canonical"[^>]*>/)?.[0] ?? '', 'href');
          if (!canonical || !canonical.startsWith(site)) continue;
          const alternates = [...head.matchAll(/<link rel="alternate" hreflang="[^"]+"[^>]*>/g)].map((m) => ({
            lang: attr(m[0], 'hreflang'), href: attr(m[0], 'href'),
          }));
          const modified = attr(head.match(/<meta property="article:modified_time"[^>]*>/)?.[0] ?? '', 'content');
          entries.set(canonical, { alternates, lastmod: modified ? modified.slice(0, 10) : fallback });
        }
        const urls = [...entries.keys()].sort().map((loc) => {
          const { alternates, lastmod } = entries.get(loc);
          return [
            '<url>',
            `<loc>${esc(loc)}</loc>`,
            lastmod ? `<lastmod>${lastmod}</lastmod>` : '',
            ...alternates.map((a) => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${esc(a.href)}"/>`),
            '</url>',
          ].join('');
        });
        await writeFile(join(root, 'sitemap-0.xml'),
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`);
        await writeFile(join(root, 'sitemap-index.xml'),
          `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${site}/sitemap-0.xml</loc>${fallback ? `<lastmod>${fallback}</lastmod>` : ''}</sitemap></sitemapindex>`);
        logger.info(`sitemap-0.xml: ${urls.length} URL con hreflang y lastmod`);
      },
    },
  };
}
