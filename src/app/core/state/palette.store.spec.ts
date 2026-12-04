import { TestBed } from '@angular/core/testing';
import { PlatformService } from '../platform/platform.service';
import { PaletteStore } from './palette.store';

describe('PaletteStore multi-selection', () => {
  let store: PaletteStore;
  let copiedHtml = '';
  let copiedPlain = '';

  beforeEach(() => {
    copiedHtml = '';
    copiedPlain = '';
    TestBed.configureTestingModule({
      providers: [
        {
          provide: PlatformService,
          useValue: {
            isDesktop: false,
            supportsEyeDropper: false,
            copyText: async () => true,
            copyHtml: async (html: string, plain: string) => {
              copiedHtml = html;
              copiedPlain = plain;
              return true;
            },
            fetchWebsite: async (url: string) => ({
              finalUrl: url,
              title: 'Mock Site',
              html: '<style>:root { --brand: #0969da; }</style>',
              stylesheets: [],
              warnings: [],
            }),
            captureWebsiteScreenshot: async () => null,
            onDroppedUrl: async () => () => undefined,
          },
        },
      ],
    });
    store = TestBed.inject(PaletteStore);
    store.loadColorsIntoAnalyze(
      ['#111111', '#0969da', '#e63946', '#00a558', '#f0a905'],
      'Test Five',
    );
  });

  it('supports single click, Cmd/Ctrl toggle, Shift range, select all, deselect, and invert', () => {
    const ids = store.displayedColors().map((c) => c.id);
    expect(ids).toHaveLength(5);
    expect(store.selectedCount()).toBe(0);
    expect(store.effectiveColors()).toHaveLength(5);

    // Single click selects 1 tile and sets anchor
    store.selectColorTile(ids[1]);
    expect(store.selectedColors().map((c) => c.id)).toEqual([ids[1]]);

    // Shift+click selects contiguous range 1..3
    store.selectColorTile(ids[3], { shiftKey: true });
    expect(store.selectedColors().map((c) => c.id)).toEqual([ids[1], ids[2], ids[3]]);

    // Cmd/Ctrl+click toggles tile 2 off and tile 0 on
    store.selectColorTile(ids[2], { toggleKey: true });
    store.selectColorTile(ids[0], { toggleKey: true });
    expect(store.selectedColors().map((c) => c.id)).toEqual([ids[0], ids[1], ids[3]]);

    // Invert swaps to [2, 4]
    store.invertColorSelection();
    expect(store.selectedColors().map((c) => c.id)).toEqual([ids[2], ids[4]]);

    // Select all selects all 5
    store.selectAllColors();
    expect(store.selectedCount()).toBe(5);

    // Deselect clears all
    store.deselectAllColors();
    expect(store.selectedCount()).toBe(0);
  });

  it('copies only the selected tiles as a Gmail-compatible HTML fragment', async () => {
    const ids = store.displayedColors().map((c) => c.id);
    store.selectColorTile(ids[1]);
    store.toggleColorTile(ids[3]);

    await store.copySelectedAsHtml();

    expect(copiedHtml).toContain(`bgcolor="${ids[1]}"`);
    expect(copiedHtml).toContain(`bgcolor="${ids[3]}"`);
    expect(copiedHtml).not.toContain(`bgcolor="${ids[0]}"`);
    expect(copiedHtml).not.toContain(`bgcolor="${ids[4]}"`);
    expect(copiedPlain).toContain('Test Five (2 colors)');
  });

  it('syncs urlInput and switches to analyze when analyzing a URL or .url shortcut file', async () => {
    store.activeSection.set('explore');
    const bytes = new TextEncoder().encode('[InternetShortcut]\r\nURL=https://stripe.com/\r\n');
    await store.analyzeFiles([{ name: 'Stripe.url', mime: 'text/plain', bytes }]);

    expect(store.activeSection()).toBe('analyze');
    expect(store.urlInput()).toBe('https://stripe.com/');
    expect(store.analysis().sourceType).toBe('url');
  });
});
