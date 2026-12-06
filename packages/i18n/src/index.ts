import { th, type Messages } from './locales/th';
import { en } from './locales/en';
import { zh } from './locales/zh';

export type { Messages };
export const locales = ['th', 'en', 'zh'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'th';

export const messages: Record<Locale, Messages> = { th, en, zh };

export function getMessages(locale: Locale): Messages {
  return messages[locale] ?? messages[defaultLocale];
}
