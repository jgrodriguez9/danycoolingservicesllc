// /llms.txt: resumen del negocio en texto plano para asistentes de IA (ChatGPT, Claude, Perplexity…).
// Se arma solo con los mismos datos del sitio, así no hay que mantenerlo a mano.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '@/lib/site';
import { serviceUrl, cityUrl, blogUrl, routes } from '@/i18n/ui';
import { getPosts } from '@/lib/blog';

export const GET: APIRoute = async () => {
  const abs = (p: string) => `${site.url}${p}`;
  const services = (await getCollection('services')).sort((a, b) => a.data.order - b.data.order);
  const cities = (await getCollection('cities')).sort((a, b) => a.data.order - b.data.order);
  const faqs = (await getCollection('faqs')).sort((a, b) => a.data.order - b.data.order);
  const postsEs = await getPosts('es');
  const postsEn = await getPosts('en');
  const hours = site.hours.map((h) => `${h.days.join(', ')}: ${h.opens}–${h.closes}`).join('; ');

  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description.en}`,
    '',
    `${site.description.es}`,
    '',
    '## Contact',
    `- Spanish line (call or WhatsApp): ${site.phones.es.display}`,
    `- English line (call or WhatsApp): ${site.phones.en.display}`,
    ...(site.email ? [`- Email: ${site.email}`] : []),
    `- Hours: ${hours}`,
    `- Based in: ${site.baseCity}, ${site.region}. Residential service only (houses, apartments, condos).`,
    `- Google Business Profile: ${site.google.profileUrl}`,
    ...(site.license ? [`- Florida license: ${site.license}`] : []),
    '',
    '## Services',
    ...services.map((s) => `- [${s.data.name.en}](${abs(serviceUrl('en', s.data.slug.en))}) / [${s.data.name.es}](${abs(serviceUrl('es', s.data.slug.es))}): ${s.data.short.en}`),
    '',
    '## Service area',
    ...cities.map((c) => `- [${c.data.name}, FL](${abs(cityUrl('en', c.id))}) / [${c.data.name}, FL (español)](${abs(cityUrl('es', c.id))})`),
    '',
    '## FAQ',
    ...faqs.flatMap((f) => [`- Q: ${f.data.q.en}`, `  A: ${f.data.a.en}`]),
    '',
    '## Guides (English)',
    ...postsEn.map((p) => `- [${p.data.title}](${abs(blogUrl('en', p.data.slug))}): ${p.data.description}`),
    '',
    '## Guías (español)',
    ...postsEs.map((p) => `- [${p.data.title}](${abs(blogUrl('es', p.data.slug))}): ${p.data.description}`),
    '',
    '## Main pages',
    `- Home (Spanish): ${abs(routes.es.home)}`,
    `- Home (English): ${abs(routes.en.home)}`,
    `- Sitemap: ${abs('/sitemap-index.xml')}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
