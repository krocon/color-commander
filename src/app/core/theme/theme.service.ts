import { computed, Injectable, signal } from '@angular/core';

export type StoredTheme = 'light' | 'dark' | null;
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'color-commander-scheme';

/**
 * Color scheme controller following modern web best practices:
 * - Uses `<meta name="color-scheme">` (`light dark` for system, `light`/`dark` for override).
 * - Persists explicit overrides in `localStorage`; removes storage key when matching system on toggle.
 * - Listens to both `prefers-color-scheme` and `storage` events.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  private readonly systemDark = signal<boolean>(this.media?.matches ?? false);
  readonly stored = signal<StoredTheme>(this.readStored());

  readonly resolved = computed<ResolvedTheme>(() => {
    const explicit = this.stored();
    if (explicit) return explicit;
    return this.systemDark() ? 'dark' : 'light';
  });

  readonly isDark = computed(() => this.resolved() === 'dark');

  constructor() {
    this.syncMeta(this.stored());

    this.media?.addEventListener('change', (e) => {
      this.systemDark.set(e.matches);
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
          const next = this.readStored();
          this.stored.set(next);
          this.syncMeta(next);
        }
      });
    }
  }

  /**
   * Two-state persistent header toggle:
   * flips to the opposite of the currently rendered scheme; if that equals the system
   * preference, clears the override so the app tracks OS changes again.
   */
  toggle(): void {
    const target: ResolvedTheme = this.resolved() === 'dark' ? 'light' : 'dark';
    const system: ResolvedTheme = this.systemDark() ? 'dark' : 'light';
    const next: StoredTheme = target === system ? null : target;
    this.apply(next);
  }

  setMode(mode: StoredTheme): void {
    this.apply(mode);
  }

  private apply(next: StoredTheme): void {
    this.stored.set(next);
    this.syncMeta(next);
    try {
      if (next === null) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // storage blocked — theme still applies for the current session
    }
  }

  private readStored(): StoredTheme {
    try {
      const val = localStorage.getItem(STORAGE_KEY);
      return val === 'light' || val === 'dark' ? val : null;
    } catch {
      return null;
    }
  }

  private syncMeta(override: StoredTheme): void {
    if (typeof document === 'undefined') return;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'color-scheme';
      document.head.appendChild(meta);
    }
    meta.content = override ?? 'light dark';
  }
}
