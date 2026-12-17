// Colecciones de contenido. Hoy leen archivos JSON locales.
// Para conectar un CMS (Sanity, Storyblok, Decap, etc.) basta con cambiar
// el "loader" de cada colección; las páginas y componentes no cambian.
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { file, glob } from 'astro/loaders';

const localized = z.object({ es: z.string(), en: z.string() });

const services = defineCollection({
  loader: file('src/content/services.json'),
  schema: z.object({
    order: z.number(),
    icon: z.enum(['repair', 'install', 'maintenance', 'camera']),
    slug: localized,
    name: localized,
    short: localized,
    intro: localized,
    points: z.object({ es: z.array(z.string()), en: z.array(z.string()) }),
    signsTitle: localized,
    signs: z.object({ es: z.array(z.string()), en: z.array(z.string()) }),
  }),
});

const cities = defineCollection({
  loader: file('src/content/cities.json'),
  schema: z.object({
    order: z.number(),
    name: z.string(),
    note: localized,
  }),
});

const faqs = defineCollection({
  loader: file('src/content/faqs.json'),
  schema: z.object({ order: z.number(), q: localized, a: localized }),
});

// Reseñas: vacío por ahora. Aquí escribirá la sincronización con Google y Facebook.
const reviews = defineCollection({
  loader: file('src/content/reviews.json'),
  schema: z.object({
    author: z.string(),
    rating: z.number().min(1).max(5),
    text: z.string(),
    lang: z.enum(['es', 'en']),
    source: z.enum(['google', 'facebook']),
    url: z.string().url().optional(),
    date: z.string().optional(),
  }),
});

// Videos de TikTok: vacío hasta tener el permiso de Dany.
const videos = defineCollection({
  loader: file('src/content/videos.json'),
  schema: z.object({ url: z.string().url(), title: localized, poster: z.string().optional() }),
});

// Blog: un archivo Markdown por artículo y por idioma. "key" une las dos traducciones.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: 'src/content/blog' }),
  schema: z.object({
    key: z.string(),
    lang: z.enum(['es', 'en']),
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    /** Fecha de la última revisión del artículo (opcional). Si falta, se usa "date". */
    updated: z.coerce.date().optional(),
    minutes: z.number(),
    icon: z.enum(['repair', 'install', 'maintenance', 'sales', 'chat', 'pin']),
  }),
});

export const collections = { services, cities, faqs, reviews, videos, blog };
