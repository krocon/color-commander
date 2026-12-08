import { TestBed } from '@angular/core/testing';
import { I18nService, TRANSLATION_CATALOGS } from './i18n.service';
import {
  detectSystemLanguage,
  LANGUAGE_OPTIONS,
  pluralCategory,
  resolveLocale,
  SUPPORTED_LOCALES,
} from './i18n.types';
import { TranslationKey, TRANSLATIONS_EN } from './translations.en';

function extractPlaceholders(value: string): string[] {
  return Array.from(value.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();
}

describe('I18nService & translation catalogs', () => {
  const enKeys = Object.keys(TRANSLATIONS_EN).sort() as TranslationKey[];

  beforeEach(() => {
    localStorage.removeItem('color-commander-language');
    document.documentElement.lang = 'en';
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem('color-commander-language');
  });

  it('exposes all 6 supported languages plus system with native names', () => {
    expect(SUPPORTED_LOCALES).toEqual(['de', 'en', 'fr', 'es', 'pl', 'ru']);
    expect(LANGUAGE_OPTIONS.map((o) => o.value)).toEqual([
      'system',
      'de',
      'en',
      'fr',
      'es',
      'pl',
      'ru',
    ]);
    expect(LANGUAGE_OPTIONS.map((o) => o.label)).toEqual([
      'System',
      'Deutsch',
      'English',
      'Français',
      'Español',
      'Polski',
      'Русский',
    ]);
  });

  it('has 100% key parity, non-empty strings, and identical placeholders across all 6 languages', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const catalog = TRANSLATION_CATALOGS[locale];
      const keys = Object.keys(catalog).sort() as TranslationKey[];
      expect(keys, `key parity for ${locale}`).toEqual(enKeys);

      for (const key of enKeys) {
        const val = catalog[key];
        expect(typeof val, `${locale}.${key} type`).toBe('string');
        expect(val.trim().length, `${locale}.${key} non-empty`).toBeGreaterThan(0);
        expect(extractPlaceholders(val), `${locale}.${key} placeholders`).toEqual(
          extractPlaceholders(TRANSLATIONS_EN[key]),
        );
      }
    }
  });

  it('detects all 6 system language prefixes and falls back to English', () => {
    expect(detectSystemLanguage(['de-AT', 'en-US'])).toBe('de');
    expect(detectSystemLanguage(['en-GB'])).toBe('en');
    expect(detectSystemLanguage(['fr-CA'])).toBe('fr');
    expect(detectSystemLanguage(['es-MX'])).toBe('es');
    expect(detectSystemLanguage(['pl-PL'])).toBe('pl');
    expect(detectSystemLanguage(['ru-RU'])).toBe('ru');
    expect(detectSystemLanguage(['ja-JP', 'fr-FR'])).toBe('fr');
    expect(detectSystemLanguage(['ja-JP', 'ko-KR'])).toBe('en');
    expect(detectSystemLanguage([])).toBe('en');

    expect(resolveLocale('pl', ['de-DE'])).toBe('pl');
    expect(resolveLocale('system', ['ru-RU'])).toBe('ru');
  });

  it('computes accurate plural categories for Germanic, Romance, and Slavic locales', () => {
    expect(pluralCategory(0, 'en')).toBe('other');
    expect(pluralCategory(1, 'en')).toBe('one');
    expect(pluralCategory(2, 'en')).toBe('other');

    expect(pluralCategory(0, 'fr')).toBe('one');
    expect(pluralCategory(1, 'fr')).toBe('one');
    expect(pluralCategory(2, 'fr')).toBe('other');

    expect(pluralCategory(1, 'pl')).toBe('one');
    expect(pluralCategory(2, 'pl')).toBe('few');
    expect(pluralCategory(4, 'pl')).toBe('few');
    expect(pluralCategory(5, 'pl')).toBe('many');
    expect(pluralCategory(12, 'pl')).toBe('many');
    expect(pluralCategory(22, 'pl')).toBe('few');

    expect(pluralCategory(1, 'ru')).toBe('one');
    expect(pluralCategory(2, 'ru')).toBe('few');
    expect(pluralCategory(5, 'ru')).toBe('many');
    expect(pluralCategory(11, 'ru')).toBe('many');
    expect(pluralCategory(21, 'ru')).toBe('one');
    expect(pluralCategory(24, 'ru')).toBe('few');
  });

  it('switches language live, persists to localStorage, updates <html lang>, and formats plurals', () => {
    const i18n = TestBed.inject(I18nService);
    TestBed.flushEffects();

    i18n.setLanguage('de');
    TestBed.flushEffects();
    expect(i18n.locale()).toBe('de');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem('color-commander-language')).toBe('de');
    expect(i18n.t('app.nav.wheel')).toBe('Farbrad');
    expect(i18n.plural('store.colorCount', 1)).toBe('1 Farbe');
    expect(i18n.plural('store.colorCount', 3)).toBe('3 Farben');

    i18n.setLanguage('pl');
    TestBed.flushEffects();
    expect(document.documentElement.lang).toBe('pl');
    expect(i18n.plural('store.colorCount', 1)).toBe('1 kolor');
    expect(i18n.plural('store.colorCount', 2)).toBe('2 kolory');
    expect(i18n.plural('store.colorCount', 5)).toBe('5 kolorów');

    i18n.setLanguage('ru');
    TestBed.flushEffects();
    expect(document.documentElement.lang).toBe('ru');
    expect(i18n.plural('store.colorCount', 1)).toBe('1 цвет');
    expect(i18n.plural('store.colorCount', 3)).toBe('3 цвета');
    expect(i18n.plural('store.colorCount', 5)).toBe('5 цветов');
    expect(i18n.plural('store.colorCount', 21)).toBe('21 цвет');

    i18n.setLanguage('fr');
    TestBed.flushEffects();
    expect(document.documentElement.lang).toBe('fr');
    expect(i18n.plural('store.colorCount', 0)).toBe('0 couleur');
    expect(i18n.plural('store.colorCount', 2)).toBe('2 couleurs');

    i18n.setLanguage('system');
    TestBed.flushEffects();
    expect(localStorage.getItem('color-commander-language')).toBeNull();
  });
});
