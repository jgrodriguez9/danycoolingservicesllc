// Simulador mínimo de las "routes" de vercel.json sobre la carpeta dist/, para las pruebas.
// Reproduce lo que usamos: orden, continue, headers, has (header con regex), status, dest
// con $1, y la fase "handle: filesystem" (las rutas que siguen solo aplican si el archivo no existe).
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const types = { '.html': 'text/html; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

function fileFor(dist, path) {
  const p = join(dist, decodeURIComponent(path));
  if (existsSync(p) && statSync(p).isFile()) return p;
  const idx = join(p, 'index.html');
  if (existsSync(idx)) return idx;
  return null;
}

function matches(route, path, headers) {
  const m = new RegExp(route.src).exec(path);
  if (!m) return null;
  for (const h of route.has ?? []) {
    const v = headers[h.key.toLowerCase()];
    if (v === undefined) return null;
    if (h.value && !new RegExp(`^${h.value}$`).test(v)) return null;
  }
  return m;
}

export function route(config, dist, path, reqHeaders = {}) {
  const headers = Object.fromEntries(Object.entries(reqHeaders).map(([k, v]) => [k.toLowerCase(), v]));
  const res = { status: 200, headers: {} };
  let current = path;
  const all = config.routes;
  const fsIndex = all.findIndex((r) => r.handle === 'filesystem');
  const pre = all.slice(0, fsIndex);
  const post = all.slice(fsIndex + 1);
  for (const r of pre) {
    const m = matches(r, current, headers);
    if (!m) continue;
    Object.assign(res.headers, r.headers ?? {});
    if (r.status && !r.dest) return { ...res, status: r.status, body: '' };
    if (r.dest) current = r.dest.replace(/\$(\d)/g, (_, i) => m[i] ?? '');
    if (!r.continue) break;
  }
  let file = fileFor(dist, current);
  if (!file) {
    for (const r of post) {
      const m = matches(r, current, headers);
      if (!m) continue;
      Object.assign(res.headers, r.headers ?? {});
      if (r.status) res.status = r.status;
      if (r.dest) file = fileFor(dist, r.dest.replace(/\$(\d)/g, (_, i) => m[i] ?? ''));
      if (!r.continue) break;
    }
  }
  if (!file) return { ...res, status: 404, body: '' };
  const ext = file.slice(file.lastIndexOf('.'));
  res.headers['Content-Type'] ??= types[ext] ?? 'application/octet-stream';
  return { ...res, body: readFileSync(file, 'utf8') };
}
