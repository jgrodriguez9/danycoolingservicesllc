// Pruebas de preparación para agentes de IA. Corren sobre dist/ (npm test hace el build antes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { route } from './vercel-router.mjs';

const dist = new URL('../dist/', import.meta.url).pathname;
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const MD = { Accept: 'text/markdown' };
const HTML = { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' };
const read = (p) => readFileSync(join(dist, p), 'utf8');
const text = (html) => (html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '')
  .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function pages(dir = dist) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? pages(p) : n === 'index.html' ? [p] : [];
  });
}

test('el inicio responde Markdown con Accept: text/markdown y Vary: Accept', () => {
  const r = route(config, dist, '/', MD);
  assert.equal(r.status, 200);
  assert.match(r.headers['Content-Type'], /^text\/markdown/);
  assert.match(r.headers.Vary, /Accept/);
  assert.match(r.body, /^---\ntitle: /);
  assert.match(r.body, /# Reparación de aire acondicionado en Tampa/);
});

test('el inicio sigue respondiendo HTML a navegadores, también con Vary: Accept', () => {
  const r = route(config, dist, '/', HTML);
  assert.equal(r.status, 200);
  assert.match(r.headers['Content-Type'], /^text\/html/);
  assert.match(r.headers.Vary, /Accept/);
  assert.match(r.body, /^<!DOCTYPE html>/i);
});

test('cada página indexable tiene su index.md y responde Markdown por negociación', () => {
  for (const file of pages()) {
    const html = readFileSync(file, 'utf8');
    if (/<meta name="robots" content="[^"]*noindex/.test(html)) continue;
    const path = file.slice(dist.length - 1).replace(/index\.html$/, '');
    assert.ok(existsSync(file.replace(/index\.html$/, 'index.md')), `falta index.md en ${path}`);
    const r = route(config, dist, path, MD);
    assert.equal(r.status, 200, path);
    assert.match(r.headers['Content-Type'], /^text\/markdown/, path);
    assert.ok(r.body.length > 200, `Markdown muy corto en ${path}`);
    assert.doesNotMatch(r.body, /<script|document\.querySelector/, `quedó código en ${path}`);
  }
});

test('una URL sin barra final también negocia Markdown', () => {
  const r = route(config, dist, '/en', MD);
  assert.equal(r.status, 200);
  assert.match(r.body, /url: "https:\/\/danycoolingservices\.com\/en\/"/);
});

test('404 para agentes: estado 404 y cuerpo Markdown con enlaces a llms.txt y sitemap', () => {
  for (const path of ['/__ora-404-probe-l7g0rn9o', '/no/existe/', '/nada.html']) {
    const r = route(config, dist, path, MD);
    assert.equal(r.status, 404, path);
    assert.match(r.headers['Content-Type'], /^text\/markdown/, path);
    assert.ok(r.body.length >= 20);
    assert.match(r.body, /\/llms\.txt/);
    assert.match(r.body, /\/sitemap-index\.xml/);
  }
});

test('404 para navegadores: estado 404 y la página HTML de siempre', () => {
  const r = route(config, dist, '/__ora-404-probe-l7g0rn9o', HTML);
  assert.equal(r.status, 404);
  assert.match(r.headers['Content-Type'], /^text\/html/);
  assert.match(r.body, /No encontramos esa página/);
});

test('llms.txt sigue el formato (H1, resumen en cita) y dice cuándo usarnos', () => {
  const r = route(config, dist, '/llms.txt', {});
  assert.equal(r.status, 200);
  const lines = r.body.split('\n');
  assert.match(lines[0], /^# Dany Cooling Services LLC$/);
  assert.match(r.body, /\n> .+/);
  assert.match(r.body, /## When to use Dany Cooling Services/);
  assert.match(r.body, /## When not to use us/);
  assert.match(r.body, /## How an agent should help a user contact us/);
  assert.match(r.body, /Accept: text\/markdown/);
});

test('páginas de confianza: Nosotros, Contacto y Privacidad con más de 500 caracteres en los dos idiomas', () => {
  for (const p of ['nosotros', 'contacto', 'privacidad', 'en/about', 'en/contact', 'en/privacy']) {
    const t = text(read(`${p}/index.html`));
    assert.ok(t.length >= 500, `${p}: ${t.length} caracteres`);
  }
});

test('/about, /contact y /privacy redirigen a las páginas en inglés', () => {
  for (const [from, to] of [['/about', '/en/about/'], ['/contact/', '/en/contact/'], ['/privacy', '/en/privacy/']]) {
    const r = route(config, dist, from, HTML);
    assert.equal(r.status, 308, from);
    assert.equal(r.headers.Location, to, from);
  }
});

test('Nosotros no publica licencia ni seguro mientras no estén confirmados en site.json', () => {
  const site = JSON.parse(readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
  const html = read('nosotros/index.html');
  if (!site.license) assert.doesNotMatch(html, /Licencia de contratista/);
  if (!site.insured) assert.doesNotMatch(html, /Contamos con seguro/);
});

test('el schema del negocio declara términos de producto (knowsAbout y catálogo de servicios)', () => {
  for (const p of ['index.html', 'en/index.html']) {
    const biz = JSON.parse(read(p).match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(biz['@type'], 'HVACBusiness');
    assert.ok(biz.knowsAbout.length >= 4);
    assert.equal(biz.hasOfferCatalog.itemListElement.length, 4);
  }
  const en = JSON.parse(read('en/index.html').match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.ok(en.knowsAbout.includes('AC repair'));
  assert.match(read('en/index.html'), /AC repair/i, 'el término también aparece en la página');
});

test('cada página enlaza su versión Markdown en el <head>', () => {
  assert.match(read('index.html'), /<link rel="alternate" type="text\/markdown" href="\/index\.md">/);
  assert.match(read('en/about/index.html'), /<link rel="alternate" type="text\/markdown" href="\/en\/about\/index\.md">/);
});

test('el sitemap incluye las páginas nuevas con hreflang', () => {
  const sm = read('sitemap-0.xml');
  for (const u of ['/nosotros/', '/contacto/', '/en/about/', '/en/contact/']) assert.ok(sm.includes(`<loc>https://danycoolingservices.com${u}</loc>`), u);
  assert.match(sm, /hreflang="en" href="https:\/\/danycoolingservices\.com\/en\/about\/"/);
});

test('todos los enlaces <a> del HTML tienen href (rastreables)', () => {
  for (const p of ['index.html', 'en/index.html', 'contacto/index.html']) {
    const sinHref = (read(p).match(/<a\b[^>]*>/g) ?? []).filter((a) => !/\shref="[^"]+"/.test(a));
    assert.deepEqual(sinHref, [], p);
  }
  assert.match(read('index.html'), /<a [^>]*href="tel:\+18135210110"[^>]*data-cc-call-link/);
});
