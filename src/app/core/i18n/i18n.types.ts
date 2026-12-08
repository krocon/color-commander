export type SupportedLocale = 'de' | 'en' | 'fr' | 'es' | 'pl' | 'ru';

export type LanguageSetting = 'system' | SupportedLocale;

export type PluralCategory = 'one' | 'few' | 'many' | 'other';

export interface LanguageOption {
  readonly value: LanguageSetting;
  readonly label: string;
  readonly lang?: SupportedLocale;
}

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['de', 'en', 'fr', 'es', 'pl', 'ru'];

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { value: 'system', label: 'System' },
  { value: 'de', label: 'Deutsch', lang: 'de' },
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'fr', label: 'Français', lang: 'fr' },
  { value: 'es', label: 'Español', lang: 'es' },
  { value: 'pl', label: 'Polski', lang: 'pl' },
  { value: 'ru', label: 'Русский', lang: 'ru' },
];

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return (
    value === 'de' ||
    value === 'en' ||
    value === 'fr' ||
    value === 'es' ||
    value === 'pl' ||
    value === 'ru'
  );
}

export function isLanguageSetting(value: unknown): value is LanguageSetting {
  return value === 'system' || isSupportedLocale(value);
}

export function localeFromTag(tag: string | null | undefined): SupportedLocale | null {
  const base = (tag ?? '').trim().toLowerCase().split(/[-_]/)[0];
  return isSupportedLocale(base) ? base : null;
}

export function detectSystemLanguage(locales?: readonly string[]): SupportedLocale {
  const candidates =
    locales ??
    (typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  for (const tag of candidates) {
    const matched = localeFromTag(tag);
    if (matched) return matched;
  }
  return 'en';
}

export function resolveLocale(
  setting: LanguageSetting,
  locales?: readonly string[],
): SupportedLocale {
  if (setting !== 'system') return setting;
  return detectSystemLanguage(locales);
}

export function pluralCategory(count: number, locale: SupportedLocale): PluralCategory {
  const n = Math.abs(Math.trunc(count));
  switch (locale) {
    case 'fr':
      return n === 0 || n === 1 ? 'one' : 'other';
    case 'de':
    case 'en':
    case 'es':
      return n === 1 ? 'one' : 'other';
    case 'pl': {
      if (n === 1) return 'one';
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'few';
      return 'many';
    }
    case 'ru': {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return 'one';
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'few';
      return 'many';
    }
  }
}
