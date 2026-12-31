import { DEFAULT_LOCALE, LOCALE_CODES, type Locale, type LocaleCopy } from './types.ts';
import en from './en.ts';
import zhHans from './zh-Hans.ts';
import zhHant from './zh-Hant.ts';
import ja from './ja.ts';

const COPY: Record<Locale, LocaleCopy> = {
  en,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  ja,
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALE_CODES as readonly string[]).includes(value);
}

export function getCopy(locale: Locale): LocaleCopy {
  return COPY[locale];
}

/** Resolve a browser language tag against the supported locales. */
export function resolveLocale(candidate: string | null | undefined): Locale | null {
  if (!candidate) return null;
  const normalized = candidate.toLowerCase();
  if (normalized === 'zh-hant' || normalized.startsWith('zh-hant-') || normalized === 'zh-tw' || normalized === 'zh-hk' || normalized === 'zh-mo') {
    return 'zh-Hant';
  }
  if (normalized === 'zh' || normalized === 'zh-hans' || normalized.startsWith('zh-hans-') || normalized === 'zh-cn' || normalized === 'zh-sg') {
    return 'zh-Hans';
  }
  if (normalized === 'ja' || normalized.startsWith('ja-')) return 'ja';
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en';
  return null;
}

export { DEFAULT_LOCALE, LOCALE_CODES, COPY };
export type { Locale, LocaleCopy };
