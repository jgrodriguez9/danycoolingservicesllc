import site from '@/data/site.json';
import type { Lang } from '@/i18n/ui';

export { site };

/** Teléfono principal según el idioma de la página. */
export const phoneFor = (lang: Lang) => site.phones[lang];

/** Enlace de WhatsApp con un mensaje inicial opcional. */
/** WhatsApp de cada idioma: el de español atiende en español y el de inglés en inglés. */
export const waNumber = (lang: Lang) => site.whatsapp[lang];

/** Enlace de WhatsApp del idioma indicado, con un mensaje inicial opcional. */
export const waLink = (lang: Lang, text?: string) =>
  `https://wa.me/${site.whatsapp[lang]}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const waGreeting = (lang: Lang) =>
  lang === 'es'
    ? 'Hola, vi su página y necesito ayuda con mi aire acondicionado.'
    : 'Hi, I saw your website and need help with my AC.';
