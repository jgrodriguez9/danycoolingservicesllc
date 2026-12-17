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

const dayNames = {
  es: { Monday: 'lunes', Tuesday: 'martes', Wednesday: 'miércoles', Thursday: 'jueves', Friday: 'viernes', Saturday: 'sábado', Sunday: 'domingo' },
  en: { Monday: 'Monday', Tuesday: 'Tuesday', Wednesday: 'Wednesday', Thursday: 'Thursday', Friday: 'Friday', Saturday: 'Saturday', Sunday: 'Sunday' },
} as const;
const clock = (hhmm: string, lang: Lang) => {
  const [h, m] = hhmm.split(':').map(Number);
  const h12 = h % 12 || 12;
  return `${h12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};

/** Horario en texto, sacado de site.json ("lunes a viernes, de 6 am a 10 pm"). */
export const hoursText = (lang: Lang) =>
  site.hours
    .map((h) => {
      const names = h.days.map((d) => dayNames[lang][d as keyof (typeof dayNames)['es']]);
      const days = names.length > 2 ? `${names[0]} ${lang === 'es' ? 'a' : 'to'} ${names[names.length - 1]}` : names.join(lang === 'es' ? ' y ' : ' and ');
      return lang === 'es'
        ? `${days}, de ${clock(h.opens, lang)} a ${clock(h.closes, lang)}`
        : `${days}, ${clock(h.opens, lang)} to ${clock(h.closes, lang)}`;
    })
    .join('; ');
