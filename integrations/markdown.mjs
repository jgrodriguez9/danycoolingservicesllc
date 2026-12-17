// Versión Markdown de cada página, para agentes de IA.
// Al final del build lee cada HTML generado y escribe a su lado un index.md con:
//   - un encabezado YAML (título, descripción, URL canónica, idioma y versión en el otro idioma),
//   - el contenido de <main> convertido a Markdown (sin scripts, formularios ni iconos),
//   - un pie con los teléfonos y enlaces a /llms.txt y al sitemap.
// También escribe /404.md, el cuerpo que reciben los agentes cuando piden una página que no existe.
// vercel.json decide cuándo servir estos archivos (Accept: text/markdown).
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, dirname, basename } from 'node:path';
import TurndownService from 'turndown';

const attr = (tag, name) => tag?.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const decode = (s = '') =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'");
const yaml = (s) => JSON.stringify(s); // una cadena JSON es una cadena YAML válida

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export function makeTurndown(site) {
  const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced', emDelimiter: '*' });
  td.remove(['script', 'style', 'noscript', 'form', 'svg', 'button', 'template', 'iframe']);
  td.addRule('noImages', { filter: 'img', replacement: () => '' });
  // Elementos decorativos o de navegación del carrusel.
  td.addRule('hidden', {
    filter: (node) => node.getAttribute?.('aria-hidden') === 'true' || node.hasAttribute?.('hidden'),
    replacement: () => '',
  });
  // Enlaces absolutos, para que sirvan fuera del sitio.
  td.addRule('absLinks', {
    filter: (node) => node.nodeName === 'A' && node.getAttribute('href'),
    replacement: (content, node) => {
      const text = content.replace(/\s+/g, ' ').trim();
      if (!text) return '';
      let href = node.getAttribute('href');
      if (href.startsWith('/') || href.startsWith('#')) href = new URL(href, `${site}/`).href;
      // Tarjetas: un enlace que envuelve un título y un texto. Se deja el bloque y el enlace al final.
      if (node.querySelector('h1,h2,h3,h4,h5,h6,p')) return `\n\n${content.trim()}\n\n<${href}>\n\n`;
      return `[${text}](${href})`;
    },
  });
  // <details>/<summary> (preguntas frecuentes): la pregunta como encabezado.
  td.addRule('summary', { filter: 'summary', replacement: (content) => `\n\n### ${content.replace(/\s+/g, ' ').trim()}\n\n` });
  return td;
}

/** Convierte una página HTML completa a Markdown. Devuelve null si la página no debe tener versión Markdown. */
export function pageToMarkdown(html, { site, td, contact }) {
  const head = html.slice(0, html.indexOf('</head>'));
  if (/<meta name="robots" content="[^"]*noindex/.test(head)) return null;
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if (!main) return null;
  const title = decode(head.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
  const description = decode(attr(head.match(/<meta name="description"[^>]*>/)?.[0], 'content'));
  const canonical = attr(head.match(/<link rel="canonical"[^>]*>/)?.[0], 'href');
  const lang = attr(html.match(/<html[^>]*>/)?.[0], 'lang');
  const alternates = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
    .filter((m) => m[1] !== 'x-default' && m[1] !== lang)
    .map((m) => ({ lang: m[1], href: m[2] }));
  const body = td.turndown(main).replace(/\n{3,}/g, '\n\n').trim();
  const front = [
    '---',
    `title: ${yaml(title)}`,
    `description: ${yaml(description)}`,
    `url: ${yaml(canonical)}`,
    `language: ${yaml(lang)}`,
    ...alternates.map((a) => `alternate_${a.lang}: ${yaml(a.href)}`),
    '---',
  ].join('\n');
  return `${front}\n\n${body}\n\n---\n\n${contact}\n`;
}

export function contactFooter(siteData) {
  const s = siteData;
  return [
    `**${s.name}** · Tampa, FL · residential AC service in English and Spanish.`,
    `- Spanish line (call or WhatsApp): ${s.phones.es.display} · https://wa.me/${s.whatsapp.es}`,
    `- English line (call or WhatsApp): ${s.phones.en.display} · https://wa.me/${s.whatsapp.en}`,
    `- Business summary for AI agents: ${s.url}/llms.txt`,
    `- All pages: ${s.url}/sitemap-index.xml`,
  ].join('\n');
}

export function notFoundMarkdown(siteData) {
  const u = siteData.url;
  return `# 404: page not found

The page you requested does not exist on ${u.replace('https://', '')}. Check the address, or start from one of these links:

- [Home (English)](${u}/en/)
- [Inicio (español)](${u}/)
- [llms.txt: business summary, services, service area and contact for AI agents](${u}/llms.txt)
- [Sitemap with every page](${u}/sitemap-index.xml)

La página que buscas no existe. Revisa la dirección o empieza desde el [inicio](${u}/).

---

${contactFooter(siteData)}
`;
}

export default function markdown() {
  let site;
  return {
    name: 'dany-markdown',
    hooks: {
      'astro:config:done': ({ config }) => { site = config.site.replace(/\/$/, ''); },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const siteData = JSON.parse(await readFile(new URL('../src/data/site.json', import.meta.url), 'utf8'));
        const td = makeTurndown(site);
        const contact = contactFooter(siteData);
        let n = 0;
        for (const file of await htmlFiles(root)) {
          if (basename(file) !== 'index.html') continue; // solo páginas con URL de carpeta (/x/)
          const md = pageToMarkdown(await readFile(file, 'utf8'), { site, td, contact });
          if (!md) continue;
          await writeFile(join(dirname(file), 'index.md'), md);
          n++;
        }
        await writeFile(join(root, '404.md'), notFoundMarkdown(siteData));
        logger.info(`${n} páginas en Markdown + 404.md`);
      },
    },
  };
}
