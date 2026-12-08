import { computed, effect, Injectable, signal } from '@angular/core';
import {
  isLanguageSetting,
  LANGUAGE_OPTIONS,
  LanguageSetting,
  pluralCategory,
  resolveLocale,
  SupportedLocale,
} from './i18n.types';
import { TRANSLATIONS_DE } from './translations.de';
import { TranslationCatalog, TranslationKey, TRANSLATIONS_EN } from './translations.en';
import { TRANSLATIONS_ES } from './translations.es';
import { TRANSLATIONS_FR } from './translations.fr';
import { TRANSLATIONS_PL } from './translations.pl';
import { TRANSLATIONS_RU } from './translations.ru';

const STORAGE_KEY = 'color-commander-language';

export const TRANSLATION_CATALOGS: Readonly<Record<SupportedLocale, TranslationCatalog>> = {
  de: TRANSLATIONS_DE,
  en: TRANSLATIONS_EN,
  fr: TRANSLATIONS_FR,
  es: TRANSLATIONS_ES,
  pl: TRANSLATIONS_PL,
  ru: TRANSLATIONS_RU,
};

const CATEGORY_KEY_MAP: Readonly<Record<string, TranslationKey>> = {
  All: 'explore.cat.All',
  Saved: 'explore.cat.Saved',
  Minimal: 'explore.cat.Minimal',
  Editorial: 'explore.cat.Editorial',
  'UI System': 'explore.cat.UISystem',
  Bauhaus: 'explore.cat.Bauhaus',
  Nordic: 'explore.cat.Nordic',
  Earth: 'explore.cat.Earth',
  Vibrant: 'explore.cat.Vibrant',
  Pastel: 'explore.cat.Pastel',
  'Dark UI': 'explore.cat.DarkUI',
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  private readonly systemTick = signal(0);

  readonly options = LANGUAGE_OPTIONS;
  readonly setting = signal<LanguageSetting>(this.readStored());

  readonly locale = computed<SupportedLocale>(() => {
    this.systemTick();
    return resolveLocale(this.setting());
  });

  constructor() {
    effect(() => {
      const lang = this.locale();
      if (typeof document !== 'undefined') {
        document.documentElement.lang = lang;
      }
      if (this.isDesktop) {
        void this.syncBackendLanguage(this.setting());
      }
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('languagechange', () => {
        this.systemTick.update((n) => n + 1);
      });
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
          this.setting.set(this.readStored());
        }
      });
    }
  }

  setLanguage(next: LanguageSetting): void {
    this.setting.set(next);
    try {
      if (next === 'system') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // storage blocked — language still applies for the current session
    }
  }

  t(key: TranslationKey, params?: Readonly<Record<string, string | number>>): string {
    const catalog = TRANSLATION_CATALOGS[this.locale()];
    let text = catalog[key] ?? TRANSLATIONS_EN[key];
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{${k}}`, String(v));
      }
    }
    return text;
  }

  plural(
    baseKey:
      | 'store.selectedTile'
      | 'store.allTiles'
      | 'store.colorCount'
      | 'store.cssVarCount'
      | 'store.cssVarShort',
    count: number,
    params?: Readonly<Record<string, string | number>>,
  ): string {
    const category = pluralCategory(count, this.locale());
    const key = `${baseKey}_${category}` as TranslationKey;
    return this.t(key, { count, ...params });
  }

  categoryLabel(category: string): string {
    const key = CATEGORY_KEY_MAP[category];
    return key ? this.t(key) : category;
  }

  private readStored(): LanguageSetting {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return isLanguageSetting(raw) ? raw : 'system';
    } catch {
      return 'system';
    }
  }

  private async syncBackendLanguage(setting: LanguageSetting): Promise<void> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('set_language', { language: setting });
    } catch {
      // ignore if backend command unavailable in web / test environment
    }
  }
}
