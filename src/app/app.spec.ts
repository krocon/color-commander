import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { PlatformService } from './core/platform/platform.service';
import { PaletteStore } from './core/state/palette.store';
import { EDITOR_LOADER } from './shared/code-editor/code-editor';

function createDragEvent(
  type: 'dragenter' | 'dragover' | 'dragleave' | 'drop',
  options: {
    data?: Record<string, string>;
    extraTypes?: readonly string[];
    files?: readonly File[];
    effectAllowed?: string;
  } = {},
): DragEvent {
  const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
  const map = new Map<string, string>(Object.entries(options.data ?? {}));
  const fileList = options.files ?? [];
  const types = Array.from(
    new Set([
      ...Object.keys(options.data ?? {}),
      ...(options.extraTypes ?? []),
      ...(fileList.length > 0 ? ['Files'] : []),
    ]),
  );
  const dataTransfer = {
    types,
    files: fileList,
    effectAllowed: options.effectAllowed ?? 'all',
    dropEffect: 'none',
    getData: (format: string) => map.get(format) ?? '',
  };
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  return event;
}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: EDITOR_LOADER, useValue: () => Promise.reject(new Error('test')) }],
    }).compileComponents();
  });

  it('renders the minimalist shell with all 6 studio navigation tabs', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.brand-name')?.textContent?.trim()).toBe('Color Commander');
    const tabs = Array.from(el.querySelectorAll('.nav-tab')).map((b) => b.textContent?.trim());
    expect(tabs).toEqual(['Analyze', 'Color Wheel', 'Image', 'Gradient', 'Contrast', 'Explore']);
  });

  it('displays initial sample design system swatch cards', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const cards = el.querySelectorAll('.color-card');
    expect(cards.length).toBeGreaterThan(5);
  });

  it('switches studio tabs cleanly', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const exploreBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('.nav-tab')).find(
      (b) => b.textContent?.trim() === 'Explore',
    );
    exploreBtn?.click();
    fixture.detectChanges();
    expect(el.querySelector('app-explore-view')).not.toBeNull();
  });

  it('shows the URL drop overlay and analyzes a website URL dragged from a browser', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(PaletteStore);
    const analyzeUrlSpy = vi.spyOn(store, 'analyzeUrl').mockResolvedValue();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const enterEv = createDragEvent('dragenter', {
      data: { 'text/uri-list': '', 'text/plain': '' },
      effectAllowed: 'copyLink',
    });
    window.dispatchEvent(enterEv);
    fixture.detectChanges();

    expect(enterEv.defaultPrevented).toBe(true);
    expect(el.querySelector('.drop-card strong')?.textContent?.trim()).toBe(
      'Drop URL to Analyze Website',
    );

    const dropEv = createDragEvent('drop', {
      data: {
        'text/uri-list': '# Stripe\r\nhttps://stripe.com/pricing',
        'text/plain': 'https://stripe.com/pricing',
      },
    });
    window.dispatchEvent(dropEv);
    await Promise.resolve();
    fixture.detectChanges();

    expect(dropEv.defaultPrevented).toBe(true);
    expect(el.querySelector('.drop-overlay')).toBeNull();
    expect(analyzeUrlSpy).toHaveBeenCalledWith('https://stripe.com/pricing');
  });

  it('extracts and analyzes a URL from a dropped macOS .webloc shortcut file', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(PaletteStore);
    const analyzeUrlSpy = vi.spyOn(store, 'analyzeUrl').mockResolvedValue();
    const analyzeFilesSpy = vi.spyOn(store, 'analyzeFiles').mockResolvedValue();
    fixture.detectChanges();

    const weblocXml =
      '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>URL</key><string>https://github.com/krocon/color-commander</string></dict></plist>';
    const weblocFile = new File([weblocXml], 'Color Commander.webloc', {
      type: 'application/octet-stream',
    });

    const dropEv = createDragEvent('drop', { files: [weblocFile] });
    window.dispatchEvent(dropEv);
    await new Promise((r) => setTimeout(r, 0));

    expect(analyzeUrlSpy).toHaveBeenCalledWith('https://github.com/krocon/color-commander');
    expect(analyzeFilesSpy).not.toHaveBeenCalled();
  });

  it('ignores internal drags started inside the app window', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    window.dispatchEvent(new Event('dragstart', { bubbles: true }));
    const enterEv = createDragEvent('dragenter', { data: { 'text/plain': '' } });
    window.dispatchEvent(enterEv);
    fixture.detectChanges();

    expect(enterEv.defaultPrevented).toBe(false);
    expect(el.querySelector('.drop-overlay')).toBeNull();

    window.dispatchEvent(new Event('dragend', { bubbles: true }));
  });

  it('shows a helpful toast when non-URL plain text is dropped onto the app', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(PaletteStore);
    const analyzeUrlSpy = vi.spyOn(store, 'analyzeUrl').mockResolvedValue();
    fixture.detectChanges();

    const dropEv = createDragEvent('drop', {
      data: { 'text/plain': 'just some plain text without a url' },
    });
    window.dispatchEvent(dropEv);
    await Promise.resolve();

    expect(analyzeUrlSpy).not.toHaveBeenCalled();
    expect(store.toast()).toContain('Drop a website URL');
  });

  it('forwards URLs received from the desktop navigation drop guard', async () => {
    let desktopHandler: ((url: string) => void) | null = null;
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: EDITOR_LOADER, useValue: () => Promise.reject(new Error('test')) },
        {
          provide: PlatformService,
          useValue: {
            isDesktop: true,
            supportsEyeDropper: false,
            onDroppedUrl: async (handler: (url: string) => void) => {
              desktopHandler = handler;
              return () => undefined;
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(PaletteStore);
    const analyzeUrlSpy = vi.spyOn(store, 'analyzeUrl').mockResolvedValue();
    fixture.detectChanges();
    await Promise.resolve();

    expect(desktopHandler).not.toBeNull();
    desktopHandler!('https://angular.dev/');
    expect(analyzeUrlSpy).toHaveBeenCalledWith('https://angular.dev/');
  });

  it('switches UI language live via the header language selector', () => {
    localStorage.removeItem('color-commander-language');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector<HTMLSelectElement>('#cc-lang-select');
    expect(select).not.toBeNull();

    select!.value = 'de';
    select!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const deTabs = Array.from(el.querySelectorAll('.nav-tab')).map((b) => b.textContent?.trim());
    expect(deTabs).toEqual(['Analysieren', 'Farbrad', 'Bild', 'Verlauf', 'Kontrast', 'Entdecken']);
    expect(document.documentElement.lang).toBe('de');

    select!.value = 'ru';
    select!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const ruTabs = Array.from(el.querySelectorAll('.nav-tab')).map((b) => b.textContent?.trim());
    expect(ruTabs).toEqual([
      'Анализ',
      'Цветовой круг',
      'Изображение',
      'Градиент',
      'Контраст',
      'Обзор',
    ]);
    expect(document.documentElement.lang).toBe('ru');

    select!.value = 'system';
    select!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    localStorage.removeItem('color-commander-language');
  });
});
