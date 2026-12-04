import {
  applyCompatibleDropEffect,
  classifyExternalDrag,
  extractUrlFromDataTransfer,
  extractUrlFromShortcutFile,
  isUrlShortcutFileName,
  parseDroppedUrl,
} from './drop-url';

function createMockDataTransfer(
  entries: Record<string, string>,
  extraTypes: readonly string[] = [],
  effectAllowed = 'all',
): DataTransfer {
  const map = new Map<string, string>(Object.entries(entries));
  const types = Array.from(new Set([...Object.keys(entries), ...extraTypes]));
  return {
    types,
    effectAllowed,
    dropEffect: 'none',
    getData(format: string): string {
      return map.get(format) ?? '';
    },
  } as unknown as DataTransfer;
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

describe('drop-url helpers', () => {
  describe('classifyExternalDrag', () => {
    it('classifies explicit browser URL drags, files, mixed drags, and plain text', () => {
      expect(
        classifyExternalDrag(createMockDataTransfer({ 'text/uri-list': '', 'text/plain': '' })),
      ).toBe('url');
      expect(classifyExternalDrag(createMockDataTransfer({ 'public.url': '' }))).toBe('url');
      expect(classifyExternalDrag(createMockDataTransfer({ 'text/x-moz-url': '' }))).toBe('url');
      expect(classifyExternalDrag(createMockDataTransfer({}, ['Files']))).toBe('file');
      expect(classifyExternalDrag(createMockDataTransfer({ 'text/uri-list': '' }, ['Files']))).toBe(
        'mixed',
      );
      expect(classifyExternalDrag(createMockDataTransfer({ 'text/plain': '' }))).toBe('text');
      expect(classifyExternalDrag(createMockDataTransfer({}))).toBeNull();
      expect(classifyExternalDrag(null)).toBeNull();
    });
  });

  describe('applyCompatibleDropEffect', () => {
    it('matches effectAllowed so drops are never rejected due to effect mismatch', () => {
      const linkOnly = createMockDataTransfer({}, [], 'link');
      applyCompatibleDropEffect(linkOnly, 'copy');
      expect(linkOnly.dropEffect).toBe('link');

      const copyOnly = createMockDataTransfer({}, [], 'copy');
      applyCompatibleDropEffect(copyOnly, 'link');
      expect(copyOnly.dropEffect).toBe('copy');

      const allAllowed = createMockDataTransfer({}, [], 'all');
      applyCompatibleDropEffect(allAllowed, 'link');
      expect(allAllowed.dropEffect).toBe('link');
    });
  });

  describe('parseDroppedUrl', () => {
    it('accepts valid http(s) URLs and strips surrounding angle brackets', () => {
      expect(parseDroppedUrl('https://stripe.com/pricing?plan=pro')).toBe(
        'https://stripe.com/pricing?plan=pro',
      );
      expect(parseDroppedUrl('  <http://localhost:3000/app>  ')).toBe('http://localhost:3000/app');
    });

    it('supports bare domains and localhost when allowBareDomain is enabled', () => {
      expect(parseDroppedUrl('stripe.com', { allowBareDomain: true })).toBe('https://stripe.com/');
      expect(parseDroppedUrl('github.com/krocon/color-commander', { allowBareDomain: true })).toBe(
        'https://github.com/krocon/color-commander',
      );
      expect(parseDroppedUrl('localhost:4200/theme', { allowBareDomain: true })).toBe(
        'http://localhost:4200/theme',
      );
      expect(parseDroppedUrl('127.0.0.1:8080', { allowBareDomain: true })).toBe(
        'http://127.0.0.1:8080/',
      );
    });

    it('rejects non-http schemes, whitespace text, and standalone local filenames', () => {
      expect(parseDroppedUrl('file:///Users/test/page.html', { allowBareDomain: true })).toBeNull();
      expect(parseDroppedUrl('javascript:alert(1)', { allowBareDomain: true })).toBeNull();
      expect(parseDroppedUrl('mailto:hi@example.com', { allowBareDomain: true })).toBeNull();
      expect(parseDroppedUrl('hello world', { allowBareDomain: true })).toBeNull();
      expect(parseDroppedUrl('styles.css', { allowBareDomain: true })).toBeNull();
      expect(parseDroppedUrl('brand.pdf', { allowBareDomain: true })).toBeNull();
      expect(parseDroppedUrl('logo.png', { allowBareDomain: true })).toBeNull();
    });
  });

  describe('extractUrlFromDataTransfer', () => {
    it('parses RFC 2483 text/uri-list skipping comment lines', () => {
      const dt = createMockDataTransfer({
        'text/uri-list': '# Stripe Pricing\r\nhttps://stripe.com/pricing\r\nhttps://stripe.com/',
        'text/plain': 'Stripe Pricing',
      });
      expect(extractUrlFromDataTransfer(dt)).toBe('https://stripe.com/pricing');
    });

    it('parses Firefox text/x-moz-url and macOS public.url formats', () => {
      const firefoxDt = createMockDataTransfer({
        'text/x-moz-url': 'https://angular.dev/overview\nAngular',
      });
      expect(extractUrlFromDataTransfer(firefoxDt)).toBe('https://angular.dev/overview');

      const safariDt = createMockDataTransfer({
        'public.url': 'https://webkit.org/',
      });
      expect(extractUrlFromDataTransfer(safariDt)).toBe('https://webkit.org/');
    });

    it('falls back to plain text URLs (including bare omnibox drags) and HTML anchor hrefs', () => {
      const omniboxTextDt = createMockDataTransfer({
        'text/plain': 'github.com/krocon/color-commander',
      });
      expect(extractUrlFromDataTransfer(omniboxTextDt)).toBe(
        'https://github.com/krocon/color-commander',
      );

      const htmlLinkDt = createMockDataTransfer({
        'text/plain': 'Visit docs',
        'text/html': '<a href="https://example.com/docs?a=1&amp;b=2">Visit docs</a>',
      });
      expect(extractUrlFromDataTransfer(htmlLinkDt)).toBe('https://example.com/docs?a=1&b=2');
    });

    it('ignores file:// URIs and plain prose', () => {
      const fileUriDt = createMockDataTransfer({
        'text/uri-list': 'file:///Users/demo/brand.pdf',
      });
      expect(extractUrlFromDataTransfer(fileUriDt)).toBeNull();

      const proseDt = createMockDataTransfer({
        'text/plain': 'body { color: #0969da; }',
      });
      expect(extractUrlFromDataTransfer(proseDt)).toBeNull();
    });
  });

  describe('extractUrlFromShortcutFile', () => {
    const encoder = new TextEncoder();

    it('recognizes shortcut file names', () => {
      expect(isUrlShortcutFileName('Stripe.webloc')).toBe(true);
      expect(isUrlShortcutFileName('Site.URL')).toBe(true);
      expect(isUrlShortcutFileName('bookmark.desktop')).toBe(true);
      expect(isUrlShortcutFileName('styles.css')).toBe(false);
    });

    it('parses XML .webloc plists', () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
        <plist version="1.0">
          <dict>
            <key>URL</key>
            <string>https://example.com/theme?mode=dark&amp;v=2</string>
          </dict>
        </plist>`;
      expect(
        extractUrlFromShortcutFile({ name: 'Example.webloc', bytes: encoder.encode(xml) }),
      ).toBe('https://example.com/theme?mode=dark&v=2');
    });

    it('parses real macOS binary bplist00 .webloc files (ASCII and UTF-16BE)', () => {
      // Generated via macOS plistlib for {"URL": "https://stripe.com/pricing?plan=pro&ref=drag"}
      const asciiPlist = hexToBytes(
        '62706c6973743030d101025355524c5f102c68747470733a2f2f7374726970652e636f6d2f70726963696e673f706c616e3d70726f267265663d64726167080b0f000000000000010100000000000000030000000000000000000000000000003e',
      );
      expect(extractUrlFromShortcutFile({ name: 'Stripe.webloc', bytes: asciiPlist })).toBe(
        'https://stripe.com/pricing?plan=pro&ref=drag',
      );

      // Generated via macOS plistlib for {"URL": "https://münchen.de/über"}
      const unicodePlist = hexToBytes(
        '62706c6973743030d101025355524c6f101700680074007400700073003a002f002f006d00fc006e006300680065006e002e00640065002f00fc006200650072080b0f0000000000000101000000000000000300000000000000000000000000000040',
      );
      expect(extractUrlFromShortcutFile({ name: 'Muenchen.webloc', bytes: unicodePlist })).toBe(
        'https://xn--mnchen-3ya.de/%C3%BCber',
      );
    });

    it('parses Windows .url and Linux .desktop Link files', () => {
      const winUrl = '[InternetShortcut]\r\nURL=https://github.com/krocon/color-commander\r\n';
      expect(extractUrlFromShortcutFile({ name: 'Repo.url', bytes: encoder.encode(winUrl) })).toBe(
        'https://github.com/krocon/color-commander',
      );

      const linuxDesktop = '[Desktop Entry]\nType=Link\nName=Stripe\nURL=https://stripe.com\n';
      expect(
        extractUrlFromShortcutFile({ name: 'stripe.desktop', bytes: encoder.encode(linuxDesktop) }),
      ).toBe('https://stripe.com/');

      const appDesktop = '[Desktop Entry]\nType=Application\nExec=demo\nURL=https://ignored.test\n';
      expect(
        extractUrlFromShortcutFile({ name: 'app.desktop', bytes: encoder.encode(appDesktop) }),
      ).toBeNull();
    });
  });
});
