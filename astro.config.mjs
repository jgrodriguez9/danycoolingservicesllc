// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from './integrations/sitemap.mjs';

export default defineConfig({
  site: 'https://danycoolingservices.com',
  trailingSlash: 'always',
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: false },
  },
  // Sitemap propio (integrations/sitemap.mjs): hreflang y lastmod en todas las URL.
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});
