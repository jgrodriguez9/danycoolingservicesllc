// Verifica en vivo lo que revisan los auditores de agentes (Ora, acceptmarkdown.com).
// Uso: node scripts/verify-agents.mjs https://danycoolingservices.com   (o la URL de un preview de Vercel)
const base = (process.argv[2] ?? 'https://danycoolingservices.com').replace(/\/$/, '');
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${msg}`); if (!ok) fails++; };
const get = (path, accept) => fetch(base + path, { headers: accept ? { Accept: accept } : {}, redirect: 'follow' });

const md = await get('/', 'text/markdown');
const mdBody = await md.text();
check(md.status === 200, `inicio con Accept: text/markdown → ${md.status}`);
check(/^text\/markdown/.test(md.headers.get('content-type') ?? ''), `Content-Type: ${md.headers.get('content-type')}`);
check(/accept/i.test(md.headers.get('vary') ?? ''), `Vary: ${md.headers.get('vary')}`);
check(mdBody.startsWith('---') && mdBody.length > 200, 'cuerpo Markdown no vacío');

const html = await get('/', 'text/html');
check(/^text\/html/.test(html.headers.get('content-type') ?? ''), `inicio con Accept: text/html → ${html.headers.get('content-type')}`);
check(/accept/i.test(html.headers.get('vary') ?? ''), `Vary en HTML: ${html.headers.get('vary')}`);

const nf = await get('/__agent-404-check', 'text/markdown');
const nfBody = await nf.text();
check(nf.status === 404, `404 con Accept: text/markdown → ${nf.status}`);
check(/^text\/markdown/.test(nf.headers.get('content-type') ?? ''), `404 Content-Type: ${nf.headers.get('content-type')}`);
check(nfBody.includes('/llms.txt'), '404 enlaza a llms.txt');

const nfh = await get('/__agent-404-check', 'text/html');
check(nfh.status === 404 && /^text\/html/.test(nfh.headers.get('content-type') ?? ''), `404 para navegadores → ${nfh.status} ${nfh.headers.get('content-type')}`);

const llms = await get('/llms.txt');
const llmsBody = await llms.text();
check(llms.status === 200 && llmsBody.includes('## When to use'), '/llms.txt con "When to use"');

for (const p of ['/about', '/contact', '/privacy', '/nosotros/', '/contacto/', '/privacidad/']) {
  const r = await get(p, 'text/html');
  check(r.status === 200, `${p} → ${r.status} (${r.url.replace(base, '')})`);
}
console.log(fails ? `\n${fails} revisiones fallaron` : '\nTodo bien');
process.exit(fails ? 1 : 0);
