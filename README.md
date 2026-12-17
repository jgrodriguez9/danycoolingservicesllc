# Dany Cooling Services · sitio web

Sitio bilingüe (español en `/`, inglés en `/en/`) hecho con Astro y Tailwind CSS 4. Es estático: no necesita servidor ni base de datos.

## Uso

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/
```

En Vercel: importar el repositorio y dejar la detección automática de Astro (build `npm run build`, salida `dist`).

## Dónde se cambia cada cosa

| Qué | Archivo |
| --- | --- |
| Teléfonos, WhatsApp, horario, licencia, redes, reseñas de Google | `src/data/site.json` |
| Servicios (texto en los dos idiomas y la dirección de cada página) | `src/content/services.json` |
| Ciudades | `src/content/cities.json` |
| Preguntas frecuentes | `src/content/faqs.json` |
| Reseñas y videos (vacíos por ahora) | `src/content/reviews.json`, `src/content/videos.json` |
| Artículos del blog (un Markdown por artículo y por idioma) | `src/content/blog/es/`, `src/content/blog/en/` |
| Foto de la cabecera | `public/hero.webp` y `public/hero-sm.webp` |
| Iconos de redes | `src/data/social-icons.json` y `src/components/SocialLinks.astro` |
| Textos de botones y secciones | `src/i18n/ui.ts` |
| Colores y letras de la marca | `src/styles/global.css` (bloque `@theme`) |

Agregar una ciudad o un servicio al JSON crea sus páginas en los dos idiomas automáticamente.

## Idioma según el navegador

En la primera visita, si el navegador está en inglés se abre `/en/`, y si está en español se queda en `/`. Si la persona cambia de idioma con el botón ES/EN, se guarda su elección. Los buscadores no se redirigen, para que Google indexe los dos idiomas. El código está en `src/layouts/Layout.astro`.

## SEO y buscadores con IA

- **Sitemap**: lo arma `integrations/sitemap.mjs` al final del build (`sitemap-index.xml` y `sitemap-0.xml`). Cada URL lleva sus hreflang (es, en, x-default) y `<lastmod>`: en los artículos es su fecha (`updated` o `date`), en el resto la del último commit.
- **llms.txt**: `src/pages/llms.txt.ts` genera `/llms.txt` con el resumen del negocio, servicios, zonas, preguntas y artículos, a partir de los mismos datos.
- **Datos estructurados**: HVACBusiness en todas las páginas (`src/layouts/Layout.astro`), BreadcrumbList en servicios, zonas y blog, Service en cada servicio, BlogPosting en cada artículo y FAQPage solo en el inicio.
- **Títulos**: si un título pasa de 60 caracteres, se quita " | Dany Cooling Services" del final automáticamente.
- **Actualizar un artículo**: agrega `updated: AAAA-MM-DD` en su encabezado; cambia `dateModified` y el `<lastmod>` del sitemap.

## Agentes de IA

- **Markdown por negociación**: `integrations/markdown.mjs` escribe un `index.md` junto a cada página al final del build. `vercel.json` (rutas) lo sirve cuando la petición trae `Accept: text/markdown`, con `Content-Type: text/markdown` y `Vary: Accept`. Los navegadores siguen recibiendo HTML.
- **404 para agentes**: con `Accept: text/markdown`, una página que no existe responde 404 con `/404.md` (enlaces a llms.txt y al sitemap). Los navegadores siguen viendo `404.html`.
- **llms.txt** incluye "When to use", "When not to use" y cómo debe un agente pasarle al usuario nuestros teléfonos.
- **Páginas de confianza**: `/nosotros/`, `/contacto/`, `/privacidad/` y sus versiones `/en/about/`, `/en/contact/`, `/en/privacy/`. `/about`, `/contact` y `/privacy` redirigen a las de inglés. La licencia y el seguro solo aparecen en Nosotros cuando se llenan `license` e `insured` en `site.json`.
- **Pruebas**: `npm test` hace el build y revisa todo lo anterior (simula las rutas de `vercel.json` sobre `dist/`).
- **Verificación en vivo** después de cada deploy: `npm run verify:agents -- https://danycoolingservices.com` (o la URL de un preview de Vercel).

## Blog

Cada artículo tiene dos archivos, uno por idioma, unidos por el campo `key`. Para publicar uno nuevo se copia un archivo existente en `es/` y otro en `en/`, y se cambian `key`, `slug`, `title`, `description`, `date` y el texto.

## Reseñas

Mientras `src/content/reviews.json` esté vacío, el sitio muestra tres espacios de muestra sin nombres ni textos inventados. Al llenar ese archivo con reseñas reales (campos `id`, `author`, `rating`, `text`, `lang`, `source`), se muestran solas.

## Preparado para un CMS

Todo el contenido pasa por colecciones de Astro definidas en `src/content.config.ts`. Para conectar un CMS se cambia el `loader` de cada colección (por ejemplo, de `file(...)` a un loader de Sanity, Storyblok o Decap) y se mantiene el mismo esquema. Las páginas y componentes no cambian.

## Pendiente antes de publicar como sitio final

- [ ] `license` en `site.json`: número de licencia de Florida (se muestra solo en el pie cuando existe).
- [x] `whatsapp`: cada número tiene WhatsApp. Español (813) 499-5941, inglés (813) 521-0110.
- [ ] `hours`: confirmar fin de semana y emergencias. Hoy dice lunes a viernes, 6 am a 10 pm, tomado de su ficha de Google.
- [ ] `email`: correo del negocio.
- [ ] `google.rating` y `google.reviewCount`: son de la ficha al 14 de diciembre de 2026. Se actualizarán solos con la sincronización de reseñas.
- [ ] Fotos y videos reales (con permiso de Dany). Activar con `features.videos`.
- [ ] Reseñas reales: llenar `reviews.json` con la sincronización de Google y Facebook.
- [ ] `google.reviewUrl`: enlace para dejar reseña, del panel de la ficha de Google.
- [ ] Foto de cabecera: es una imagen generada con IA. Cambiarla por una foto real de Dany trabajando cuando la tengamos.
- [ ] Plan de mantenimiento: no se muestra. Activar solo si Dany lo quiere (`features.maintenancePlan`, sección por construir).
- [ ] Guardar los contactos del formulario además de abrir WhatsApp.
- [ ] Instalar Google Analytics o Tag Manager. Los botones ya mandan el evento `cta_click` a `dataLayer`.
- [ ] Logo: `public/logo*.svg` es un redibujo del PNG original. Falta el visto bueno de Dany y convertir el texto a trazos para imprenta.
