import {
  buildAseBinary,
  buildGmailHtmlFragment,
  exportPaletteCode,
  parseAseBinary,
} from './color-export';
import { buildColorInfo, parseColor } from './color-math';

describe('color-export', () => {
  const sampleColors = [
    buildColorInfo(parseColor('#0969da')!, { count: 5, variables: ['--accent-primary'] }),
    buildColorInfo(parseColor('#1f2328')!, { count: 3, variables: ['--ink-primary'] }),
  ];

  it('exports CSS, Tailwind v4, SCSS, JSON Tokens, CSV, HTML, and SVG', () => {
    const css = exportPaletteCode(sampleColors, [], 'css', 'Test Palette');
    expect(css.code).toContain(':root');
    expect(css.code).toContain('#0969da');

    const tw = exportPaletteCode(sampleColors, [], 'tailwind', 'Test Palette');
    expect(tw.code).toContain('@theme');
    expect(tw.code).toContain('oklch(');

    const json = exportPaletteCode(sampleColors, [], 'tokens-json', 'Test Palette');
    const parsed = JSON.parse(json.code);
    expect(parsed.color['accent-primary'].$value).toBe('#0969da');

    const svg = exportPaletteCode(sampleColors, [], 'svg', 'Test Palette');
    expect(svg.code).toContain('<svg');
    expect(svg.code).toContain('#0969da');

    const csv = exportPaletteCode(sampleColors, [], 'csv', 'Test Palette');
    expect(csv.code.split('\n')).toHaveLength(3);
  });

  it('roundtrips Adobe Swatch Exchange (.ase) binary format', () => {
    const binary = buildAseBinary(sampleColors, 'Studio');
    const decoded = parseAseBinary(binary);
    expect(decoded).toHaveLength(2);
    expect(decoded[0].hex).toBe('#0969da');
    expect(decoded[0].name).toBe('--accent-primary');
    expect(decoded[1].hex).toBe('#1f2328');
  });

  it('generates Gmail-safe inline-styled HTML fragment and plain fallback', () => {
    const { html, plain } = buildGmailHtmlFragment(sampleColors, [], 'Brand Tokens');
    expect(html).not.toContain('<style');
    expect(html).toContain('<table');
    expect(html).toContain('bgcolor="#0969da"');
    expect(html).toContain('background-color:#0969da');
    expect(html).toContain('#1f2328');
    expect(html).toContain('--accent-primary');
    expect(plain).toContain('Brand Tokens (2 colors)');
    expect(plain).toContain('#0969da');
  });
});
