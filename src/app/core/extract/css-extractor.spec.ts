import { extractFromPlainCode, extractFromWebContent } from './css-extractor';
import { parseGplPalette } from './document-extractor';

describe('css-extractor', () => {
  it('extracts CSS custom properties and resolves multi-hop var() references', () => {
    const css = `
      :root {
        --brand-blue: #0969da;
        --link-color: var(--brand-blue);
        --surface-oklch: oklch(97.82% 0.004 247.86);
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --brand-blue: #4493f8;
        }
      }
      .btn {
        background-color: var(--link-color);
        border: 1px solid rgba(31, 35, 40, 0.2);
      }
    `;

    const res = extractFromWebContent({ stylesheets: [{ url: 'main.css', css }] });
    expect(res.cssVariables.length).toBeGreaterThanOrEqual(4);

    const linkVar = res.cssVariables.find((v) => v.name === '--link-color');
    expect(linkVar?.resolvedHex).toBe('#0969da');

    const darkVar = res.cssVariables.find(
      (v) => v.name === '--brand-blue' && v.mediaQuery?.includes('prefers-color-scheme: dark'),
    );
    expect(darkVar?.resolvedHex).toBe('#4493f8');
  });

  it('extracts inline styles, meta theme-color, and SVG fill/stroke attributes', () => {
    const html = `
      <html>
        <head><meta name="theme-color" content="#ba1650"></head>
        <body>
          <div style="color: #1f2328; background: #f6f8fa;"></div>
          <svg><rect fill="#056c5c" stroke="#ff98bb" /></svg>
        </body>
      </html>
    `;
    const res = extractFromWebContent({ html, themeColor: '#ba1650' });
    const hexes = res.colors.map((c) => c.hex);
    expect(hexes).toContain('#ba1650');
    expect(hexes).toContain('#1f2328');
    expect(hexes).toContain('#f6f8fa');
    expect(hexes).toContain('#056c5c');
    expect(hexes).toContain('#ff98bb');
  });

  it('extracts colors from JSON design tokens and GIMP .gpl palettes', () => {
    const json = `{ "brand": "#0969da", "coral": "rgb(255, 79, 114)" }`;
    const res = extractFromPlainCode(json, 'tokens.json');
    expect(res.colors.map((c) => c.hex)).toEqual(expect.arrayContaining(['#0969da', '#ff4f72']));

    const gpl = `GIMP Palette\nName: Studio\n#\n9 105 218 Cobalt\n255 152 187 Blush`;
    const gplColors = parseGplPalette(gpl, 'studio.gpl');
    expect(gplColors).toHaveLength(2);
    expect(gplColors[0].hex).toBe('#0969da');
    expect(gplColors[0].variables).toEqual(['Cobalt']);
  });
});
