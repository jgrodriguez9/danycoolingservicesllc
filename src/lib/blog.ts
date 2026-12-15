import { getCollection } from 'astro:content';
import type { Lang } from '@/i18n/ui';

/** Artículos de un idioma, del más nuevo al más viejo. */
export async function getPosts(lang: Lang) {
  const all = await getCollection('blog', (p) => p.data.lang === lang);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const formatDate = (date: Date, lang: Lang) =>
  date.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
