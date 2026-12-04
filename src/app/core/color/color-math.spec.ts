import {
  apcaContrast,
  buildColorInfo,
  clamp,
  cmykToRgb,
  contrastRatio,
  deduplicateColors,
  evaluateContrast,
  findClosestTailwind,
  formatCmyk,
  formatHex,
  formatHexAlpha,
  formatHsl,
  formatOklch,
  formatRgb,
  generateHarmony,
  hslToRgb,
  hsvToRgb,
  normalizeHue,
  oklabDistance,
  oklabToRgb,
  oklchToRgb,
  parseColor,
  parseHex,
  relativeLuminance,
  rgbToCmyk,
  rgbToHsl,
  rgbToHsv,
  rgbToOklab,
  rgbToOklch,
  simulateCvd,
  sortColors,
  suggestAccessibleColor,
} from './color-math';
import { CvdMode, HarmonyMode, Rgba } from './color.models';

describe('color-math', () => {
  describe('scalar helpers', () => {
    it('clamps values to [min, max]', () => {
      expect(clamp(-10, 0, 255)).toBe(0);
      expect(clamp(300, 0, 255)).toBe(255);
      expect(clamp(128, 0, 255)).toBe(128);
    });

    it('normalizes hues into [0, 360)', () => {
      expect(normalizeHue(0)).toBe(0);
      expect(normalizeHue(360)).toBe(0);
      expect(normalizeHue(-30)).toBe(330);
      expect(normalizeHue(750)).toBe(30);
      expect(normalizeHue(-720)).toBe(0);
    });
  });

  describe('HEX parsing and formatting', () => {
    it('parses 3-, 4-, 6-, and 8-digit hex strings with or without #', () => {
      expect(parseHex('#0969da')).toEqual({ r: 9, g: 105, b: 218, a: 1 });
      expect(parseHex('0969DA')).toEqual({ r: 9, g: 105, b: 218, a: 1 });
      expect(parseHex(' #f0a ')).toEqual({ r: 255, g: 0, b: 170, a: 1 });

      const hex4 = parseHex('#f0a8');
      expect(hex4?.r).toBe(255);
      expect(hex4?.g).toBe(0);
      expect(hex4?.b).toBe(170);
      expect(hex4?.a).toBeCloseTo(0x88 / 255, 5);

      const hex8 = parseHex('#0969da80');
      expect(hex8?.r).toBe(9);
      expect(hex8?.g).toBe(105);
      expect(hex8?.b).toBe(218);
      expect(hex8?.a).toBeCloseTo(128 / 255, 5);
    });

    it('rejects malformed hex strings', () => {
      expect(parseHex('')).toBeNull();
      expect(parseHex('#12')).toBeNull();
      expect(parseHex('#12345')).toBeNull();
      expect(parseHex('#1234567')).toBeNull();
      expect(parseHex('#123456789')).toBeNull();
      expect(parseHex('#zzzzzz')).toBeNull();
    });

    it('formats HEX and HEX-alpha with channel clamping and opacity threshold', () => {
      expect(formatHex({ r: 9, g: 105, b: 218, a: 1 })).toBe('#0969da');
      expect(formatHex({ r: -5, g: 260, b: 12.6, a: 1 })).toBe('#00ff0d');

      expect(formatHexAlpha({ r: 9, g: 105, b: 218, a: 1 })).toBe('#0969da');
      expect(formatHexAlpha({ r: 9, g: 105, b: 218, a: 0.997 })).toBe('#0969da');
      expect(formatHexAlpha({ r: 9, g: 105, b: 218, a: 0.5 })).toBe('#0969da80');
      expect(formatHexAlpha({ r: 9, g: 105, b: 218, a: 0 })).toBe('#0969da00');
    });
  });

  describe('sRGB <-> HSL conversions', () => {
    it.each<[string, Rgba, { h: number; s: number; l: number }]>([
      ['red', { r: 255, g: 0, b: 0, a: 1 }, { h: 0, s: 100, l: 50 }],
      ['yellow', { r: 255, g: 255, b: 0, a: 1 }, { h: 60, s: 100, l: 50 }],
      ['green', { r: 0, g: 255, b: 0, a: 1 }, { h: 120, s: 100, l: 50 }],
      ['cyan', { r: 0, g: 255, b: 255, a: 1 }, { h: 180, s: 100, l: 50 }],
      ['blue', { r: 0, g: 0, b: 255, a: 1 }, { h: 240, s: 100, l: 50 }],
      ['magenta', { r: 255, g: 0, b: 255, a: 1 }, { h: 300, s: 100, l: 50 }],
      ['white', { r: 255, g: 255, b: 255, a: 1 }, { h: 0, s: 0, l: 100 }],
      ['black', { r: 0, g: 0, b: 0, a: 1 }, { h: 0, s: 0, l: 0 }],
      ['mid-gray', { r: 128, g: 128, b: 128, a: 1 }, { h: 0, s: 0, l: 50.2 }],
      ['light pastel', { r: 255, g: 152, b: 187, a: 0.75 }, { h: 339.6, s: 100, l: 79.8 }],
    ])('converts %s accurately between sRGB and HSL', (_label, rgb, expected) => {
      const hsl = rgbToHsl(rgb);
      expect(hsl.h).toBeCloseTo(expected.h, 1);
      expect(hsl.s).toBeCloseTo(expected.s, 1);
      expect(hsl.l).toBeCloseTo(expected.l, 1);
      expect(hsl.a).toBe(rgb.a);

      const back = hslToRgb(hsl.h, hsl.s, hsl.l, hsl.a);
      expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(1);
      expect(back.a).toBe(rgb.a);
    });

    it('wraps hues and clamps saturation, lightness, and alpha in hslToRgb', () => {
      expect(hslToRgb(-120, 100, 50)).toEqual({ r: 0, g: 0, b: 255, a: 1 });
      expect(hslToRgb(480, 150, 50, 2)).toEqual({ r: 0, g: 255, b: 0, a: 1 });
      expect(hslToRgb(30, -20, 120, -1)).toEqual({ r: 255, g: 255, b: 255, a: 0 });
    });

    it('roundtrips diverse sRGB colors through HSL', () => {
      const samples = ['#0969da', '#ff98bb', '#ba1650', '#056c5c', '#f26419', '#1f2328', '#808080'];
      for (const hex of samples) {
        const rgb = parseHex(hex)!;
        const hsl = rgbToHsl(rgb);
        const back = hslToRgb(hsl.h, hsl.s, hsl.l, hsl.a);
        expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(1);
        expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(1);
        expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(1);
      }
    });
  });

  describe('sRGB <-> HSV conversions', () => {
    it.each<[string, Rgba, { h: number; s: number; v: number }]>([
      ['red', { r: 255, g: 0, b: 0, a: 1 }, { h: 0, s: 100, v: 100 }],
      ['yellow', { r: 255, g: 255, b: 0, a: 1 }, { h: 60, s: 100, v: 100 }],
      ['green', { r: 0, g: 255, b: 0, a: 1 }, { h: 120, s: 100, v: 100 }],
      ['cyan', { r: 0, g: 255, b: 255, a: 1 }, { h: 180, s: 100, v: 100 }],
      ['blue', { r: 0, g: 0, b: 255, a: 1 }, { h: 240, s: 100, v: 100 }],
      ['magenta', { r: 255, g: 0, b: 255, a: 1 }, { h: 300, s: 100, v: 100 }],
      ['white', { r: 255, g: 255, b: 255, a: 1 }, { h: 0, s: 0, v: 100 }],
      ['black', { r: 0, g: 0, b: 0, a: 1 }, { h: 0, s: 0, v: 0 }],
      ['mid-gray', { r: 128, g: 128, b: 128, a: 0.4 }, { h: 0, s: 0, v: 50.2 }],
    ])('converts %s accurately between sRGB and HSV', (_label, rgb, expected) => {
      const hsv = rgbToHsv(rgb);
      expect(hsv.h).toBeCloseTo(expected.h, 1);
      expect(hsv.s).toBeCloseTo(expected.s, 1);
      expect(hsv.v).toBeCloseTo(expected.v, 1);
      expect(hsv.a).toBe(rgb.a);

      const back = hsvToRgb(hsv.h, hsv.s, hsv.v, hsv.a);
      expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(1);
      expect(back.a).toBe(rgb.a);
    });

    it('roundtrips diverse sRGB colors through HSV and clamps out-of-range inputs', () => {
      const samples = ['#0969da', '#ff98bb', '#ba1650', '#056c5c', '#ffd166', '#102542'];
      for (const hex of samples) {
        const rgb = parseHex(hex)!;
        const hsv = rgbToHsv(rgb);
        const back = hsvToRgb(hsv.h, hsv.s, hsv.v, 0.8);
        expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(1);
        expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(1);
        expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(1);
        expect(back.a).toBe(0.8);
      }

      expect(hsvToRgb(-60, 120, 120, 1.5)).toEqual({ r: 255, g: 0, b: 255, a: 1 });
      expect(hsvToRgb(420, -10, 0, -0.5)).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    });
  });

  describe('sRGB <-> CMYK conversions', () => {
    it.each<[string, Rgba, { c: number; m: number; y: number; k: number }]>([
      ['black', { r: 0, g: 0, b: 0, a: 1 }, { c: 0, m: 0, y: 0, k: 100 }],
      ['white', { r: 255, g: 255, b: 255, a: 1 }, { c: 0, m: 0, y: 0, k: 0 }],
      ['red', { r: 255, g: 0, b: 0, a: 1 }, { c: 0, m: 100, y: 100, k: 0 }],
      ['green', { r: 0, g: 255, b: 0, a: 1 }, { c: 100, m: 0, y: 100, k: 0 }],
      ['blue', { r: 0, g: 0, b: 255, a: 1 }, { c: 100, m: 100, y: 0, k: 0 }],
      ['cyan', { r: 0, g: 255, b: 255, a: 1 }, { c: 100, m: 0, y: 0, k: 0 }],
      ['magenta', { r: 255, g: 0, b: 255, a: 1 }, { c: 0, m: 100, y: 0, k: 0 }],
      ['yellow', { r: 255, g: 255, b: 0, a: 1 }, { c: 0, m: 0, y: 100, k: 0 }],
      ['cobalt #0969da', { r: 9, g: 105, b: 218, a: 1 }, { c: 96, m: 52, y: 0, k: 15 }],
    ])('converts %s accurately to CMYK and back', (_label, rgb, expected) => {
      const cmyk = rgbToCmyk(rgb);
      expect(cmyk).toEqual(expected);

      const back = cmykToRgb(cmyk.c / 100, cmyk.m / 100, cmyk.y / 100, cmyk.k / 100);
      expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(3);
      expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(3);
      expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(3);
    });

    it('clamps CMYK inputs and preserves alpha', () => {
      expect(cmykToRgb(-0.2, 1.5, 0, 0, 0.5)).toEqual({ r: 255, g: 0, b: 255, a: 0.5 });
      expect(cmykToRgb(0, 0, 0, 1, 2)).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    });
  });

  describe('sRGB <-> OKLab and OKLCH conversions', () => {
    it('matches Bottosson 2020 OKLab reference coordinates for primaries and neutrals', () => {
      const black = rgbToOklab(0, 0, 0);
      expect(black.l).toBeCloseTo(0, 5);
      expect(black.a).toBeCloseTo(0, 5);
      expect(black.b).toBeCloseTo(0, 5);

      const white = rgbToOklab(255, 255, 255);
      expect(white.l).toBeCloseTo(1, 5);
      expect(white.a).toBeCloseTo(0, 5);
      expect(white.b).toBeCloseTo(0, 5);

      const red = rgbToOklab(255, 0, 0);
      expect(red.l).toBeCloseTo(0.62796, 3);
      expect(red.a).toBeCloseTo(0.22486, 3);
      expect(red.b).toBeCloseTo(0.12585, 3);

      const green = rgbToOklab(0, 255, 0);
      expect(green.l).toBeCloseTo(0.86644, 3);
      expect(green.a).toBeCloseTo(-0.23389, 3);
      expect(green.b).toBeCloseTo(0.1795, 3);

      const blue = rgbToOklab(0, 0, 255);
      expect(blue.l).toBeCloseTo(0.45201, 3);
      expect(blue.a).toBeCloseTo(-0.03246, 3);
      expect(blue.b).toBeCloseTo(-0.31153, 3);
    });

    it('roundtrips sRGB -> OKLab -> sRGB and sRGB -> OKLCH -> sRGB with sub-1-channel accuracy', () => {
      const samples = [
        '#0969da',
        '#ff98bb',
        '#ba1650',
        '#056c5c',
        '#1f2328',
        '#ffffff',
        '#000000',
        '#ff0000',
        '#00ff00',
        '#0000ff',
        '#f4f1ea',
      ];
      for (const hex of samples) {
        const rgb = parseColor(hex)!;

        const lab = rgbToOklab(rgb.r, rgb.g, rgb.b);
        const fromLab = oklabToRgb(lab, 0.75);
        expect(Math.abs(fromLab.r - rgb.r)).toBeLessThanOrEqual(1);
        expect(Math.abs(fromLab.g - rgb.g)).toBeLessThanOrEqual(1);
        expect(Math.abs(fromLab.b - rgb.b)).toBeLessThanOrEqual(1);
        expect(fromLab.a).toBe(0.75);

        const oklch = rgbToOklch(rgb);
        const fromLch = oklchToRgb(oklch.l, oklch.c, oklch.h, oklch.a);
        expect(Math.abs(fromLch.r - rgb.r)).toBeLessThanOrEqual(1);
        expect(Math.abs(fromLch.g - rgb.g)).toBeLessThanOrEqual(1);
        expect(Math.abs(fromLch.b - rgb.b)).toBeLessThanOrEqual(1);
      }

      // Achromatic grays normalize hue to 0
      const grayLch = rgbToOklch({ r: 128, g: 128, b: 128, a: 1 });
      expect(grayLch.c).toBeLessThan(0.00015);
      expect(grayLch.h).toBe(0);
      expect(formatOklch(rgbToOklch({ r: 255, g: 255, b: 255, a: 1 }))).toBe('oklch(100% 0 0)');
    });

    it('gamut-clamps extreme out-of-gamut OKLCH values cleanly into sRGB bounds', () => {
      const clamped = oklchToRgb(0.7, 0.5, 145, 1);
      expect(clamped.r).toBeGreaterThanOrEqual(0);
      expect(clamped.r).toBeLessThanOrEqual(255);
      expect(clamped.g).toBeGreaterThanOrEqual(0);
      expect(clamped.g).toBeLessThanOrEqual(255);
      expect(clamped.b).toBeGreaterThanOrEqual(0);
      expect(clamped.b).toBeLessThanOrEqual(255);
      expect(Number.isNaN(clamped.r)).toBe(false);
    });

    it('computes symmetric perceptual distances in OKLab', () => {
      const blue1: Rgba = { r: 9, g: 105, b: 218, a: 1 };
      const blue2: Rgba = { r: 14, g: 110, b: 222, a: 1 };
      const orange: Rgba = { r: 242, g: 100, b: 25, a: 1 };

      expect(oklabDistance(blue1, blue1)).toBe(0);
      expect(oklabDistance(blue1, orange)).toBeCloseTo(oklabDistance(orange, blue1), 10);
      expect(oklabDistance(blue1, blue2)).toBeLessThan(oklabDistance(blue1, orange));
    });
  });

  describe('CSS Color 4 parsing and string formatters', () => {
    it('parses hex, rgb/rgba, hsl/hsla, hwb, oklch, oklab, color(), and named notations', () => {
      expect(parseColor('#0969da')).toEqual({ r: 9, g: 105, b: 218, a: 1 });
      expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
      expect(parseColor('rgba(129, 139, 152, 0.12)')).toEqual({ r: 129, g: 139, b: 152, a: 0.12 });
      expect(parseColor('rgb(31 35 40 / 50%)')).toEqual({ r: 31, g: 35, b: 40, a: 0.5 });
      expect(parseColor('rgb(100% 50% 0% / 25%)')).toEqual({ r: 255, g: 128, b: 0, a: 0.25 });
      expect(parseColor('rgb(300, -10, 128)')).toEqual({ r: 255, g: 0, b: 128, a: 1 });

      // HSL angle units: deg, turn, rad, grad
      expect(parseColor('hsl(212 92% 45%)')).toEqual({ r: 9, g: 108, b: 220, a: 1 });
      expect(parseColor('hsl(0.5turn 100% 50%)')).toEqual({ r: 0, g: 255, b: 255, a: 1 });
      expect(parseColor('hsl(200grad 100% 50% / 0.5)')).toEqual({ r: 0, g: 255, b: 255, a: 0.5 });
      const radCyan = parseColor(`hsl(${Math.PI}rad 100% 50%)`);
      expect(radCyan).toEqual({ r: 0, g: 255, b: 255, a: 1 });

      // HWB: pure, tinted/shaded, and whiteness + blackness >= 100% gray normalization
      expect(parseColor('hwb(0 0% 0%)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
      expect(parseColor('hwb(120 20% 20% / 50%)')).toEqual({ r: 51, g: 204, b: 51, a: 0.5 });
      expect(parseColor('hwb(240 60% 60%)')).toEqual({ r: 128, g: 128, b: 128, a: 1 });

      // OKLCH & OKLab
      const oklchParsed = parseColor('oklch(53.99% 0.191 257.48)');
      expect(oklchParsed).not.toBeNull();
      expect(Math.abs(oklchParsed!.r - 9)).toBeLessThanOrEqual(1);
      expect(Math.abs(oklchParsed!.g - 105)).toBeLessThanOrEqual(1);
      expect(Math.abs(oklchParsed!.b - 218)).toBeLessThanOrEqual(1);

      expect(parseColor('oklch(1 0 none / 50%)')).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
      const oklabRed = parseColor('oklab(0.62796 0.22486 0.12585)');
      expect(oklabRed).toEqual({ r: 255, g: 0, b: 0, a: 1 });
      const oklabPctWhite = parseColor('oklab(100% 0% 0% / 80%)');
      expect(oklabPctWhite).toEqual({ r: 255, g: 255, b: 255, a: 0.8 });

      // color(srgb ...) & color(display-p3 ...) with and without alpha
      expect(parseColor('color(srgb 1 0.5 0)')).toEqual({ r: 255, g: 128, b: 0, a: 1 });
      expect(parseColor('color(srgb 1 0.5 0 / 50%)')).toEqual({ r: 255, g: 128, b: 0, a: 0.5 });
      expect(parseColor('color(display-p3 1 1 1)')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
      expect(parseColor('color(display-p3 1 0 0 / 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });

      // Named colors (case-insensitive)
      expect(parseColor('RebeccaPurple')).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    });

    it('returns null for keywords and malformed CSS color inputs', () => {
      expect(parseColor('')).toBeNull();
      expect(parseColor('transparent')).toBeNull();
      expect(parseColor('inherit')).toBeNull();
      expect(parseColor('initial')).toBeNull();
      expect(parseColor('currentColor')).toBeNull();
      expect(parseColor('not-a-color')).toBeNull();
      expect(parseColor('rgb(1, 2)')).toBeNull();
      expect(parseColor('hsl(abc 50% 50%)')).toBeNull();
      expect(parseColor('hsl(abcdeg 50% 50%)')).toBeNull();
      expect(parseColor('oklch(50% 0.1)')).toBeNull();
      expect(parseColor('color(lab 50 20 10)')).toBeNull();
    });

    it('formats RGB, HSL, OKLCH, and CMYK strings for opaque and semi-transparent colors', () => {
      const opaque: Rgba = { r: 9, g: 105, b: 218, a: 1 };
      const translucent: Rgba = { r: 9, g: 105, b: 218, a: 0.5 };

      expect(formatRgb(opaque)).toBe('rgb(9, 105, 218)');
      expect(formatRgb(translucent)).toBe('rgba(9, 105, 218, 0.5)');

      expect(formatHsl(opaque)).toBe('hsla(212, 92%, 45%, 1)');
      expect(formatHsl(translucent)).toBe('hsla(212, 92%, 45%, 0.5)');

      expect(formatCmyk(opaque)).toBe('cmyk(96%, 52%, 0%, 15%)');

      expect(formatOklch({ l: 0.5, c: 0.2, h: 120, a: 1 })).toBe('oklch(50% 0.2 120)');
      expect(formatOklch({ l: 0.5, c: 0.2, h: 120, a: 0.5 })).toBe('oklch(50% 0.2 120 / 50%)');
    });
  });

  describe('Tailwind matching, contrast, harmonies, CVD, and sorting', () => {
    it('matches exact and closest Tailwind colors', () => {
      const exact = findClosestTailwind(parseColor('#3b82f6')!);
      expect(exact.name).toBe('blue-500');
      expect(exact.exact).toBe(true);
      expect(exact.deltaE).toBe(0);

      const near = findClosestTailwind(parseColor('#0969da')!);
      expect(near.name).toContain('blue');
      expect(near.exact).toBe(false);
      expect(near.deltaE).toBeGreaterThan(0);
    });

    it('computes WCAG 2.1 luminance, contrast ratio, APCA polarity, grades, and auto-fix', () => {
      const black: Rgba = { r: 0, g: 0, b: 0, a: 1 };
      const white: Rgba = { r: 255, g: 255, b: 255, a: 1 };
      const red: Rgba = { r: 255, g: 0, b: 0, a: 1 };
      const green: Rgba = { r: 0, g: 255, b: 0, a: 1 };
      const blue: Rgba = { r: 0, g: 0, b: 255, a: 1 };

      expect(relativeLuminance(black)).toBe(0);
      expect(relativeLuminance(white)).toBeCloseTo(1, 5);
      expect(relativeLuminance(green)).toBeGreaterThan(relativeLuminance(red));
      expect(relativeLuminance(red)).toBeGreaterThan(relativeLuminance(blue));

      expect(contrastRatio(black, white)).toBeCloseTo(21, 1);
      expect(contrastRatio(black, white)).toBe(contrastRatio(white, black));
      expect(contrastRatio(red, red)).toBe(1);

      // APCA polarity: dark-on-light is positive, light-on-dark is negative, same color is 0
      expect(apcaContrast(black, white)).toBeGreaterThan(100);
      expect(apcaContrast(white, black)).toBeLessThan(-100);
      expect(apcaContrast(red, red)).toBe(0);

      expect(evaluateContrast(black, white).grade).toBe('AAA');
      expect(evaluateContrast(parseColor('#0969da')!, white).grade).toBe('AA');
      expect(evaluateContrast(parseColor('#767676')!, white).aaNormal).toBe(true);
      expect(evaluateContrast(parseColor('#949494')!, white).grade).toBe('AA Large');

      const low = parseColor('#9ca3af')!;
      const evalLow = evaluateContrast(low, white);
      expect(evalLow.aaNormal).toBe(false);
      expect(evalLow.grade).toBe('Fail');

      // Already passing returns original hex
      expect(suggestAccessibleColor(black, white, 4.5)).toBe('#000000');

      const fixedOnLight = suggestAccessibleColor(low, white, 4.5);
      expect(fixedOnLight).not.toBeNull();
      expect(contrastRatio(parseColor(fixedOnLight!)!, white)).toBeGreaterThanOrEqual(4.5);

      const fixedOnDark = suggestAccessibleColor(parseColor('#374151')!, black, 4.5);
      expect(fixedOnDark).not.toBeNull();
      expect(contrastRatio(parseColor(fixedOnDark!)!, black)).toBeGreaterThanOrEqual(4.5);
    });

    it('generates 5 valid hex colors for every harmony rule', () => {
      const modes: HarmonyMode[] = [
        'analogous',
        'monochromatic',
        'triad',
        'complementary',
        'split-complementary',
        'double-split',
        'square',
        'compound',
        'shades',
        'custom',
      ];
      for (const mode of modes) {
        const result = generateHarmony('#0969da', mode);
        expect(result).toHaveLength(5);
        expect(result[2]).toBe('#0969da');
        for (const hex of result) {
          expect(hex).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
    });

    it('simulates all CVD modes while preserving alpha', () => {
      const red: Rgba = { r: 220, g: 38, b: 38, a: 0.85 };
      expect(simulateCvd(red, 'none')).toEqual(red);

      const modes: CvdMode[] = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];
      for (const mode of modes) {
        const sim = simulateCvd(red, mode);
        expect(sim.a).toBe(0.85);
        expect(sim.r).toBeGreaterThanOrEqual(0);
        expect(sim.r).toBeLessThanOrEqual(255);
      }

      const mono = simulateCvd(red, 'achromatopsia');
      expect(mono.r).toBe(mono.g);
      expect(mono.g).toBe(mono.b);
    });

    it('builds complete ColorInfo, deduplicates in OKLab, and sorts across all modes', () => {
      const info = buildColorInfo(
        { r: 9, g: 105, b: 218, a: 1 },
        { count: 4, sources: ['main.css'], variables: ['--brand'], percent: 25 },
      );
      expect(info.hex).toBe('#0969da');
      expect(info.bestTextColor).toBe('#ffffff');
      expect(info.rgbString).toBe('rgb(9, 105, 218)');
      expect(info.cmykString).toBe('cmyk(96%, 52%, 0%, 15%)');

      const c1 = buildColorInfo(
        { r: 10, g: 105, b: 218, a: 1 },
        { count: 4, sources: ['a.css'], variables: ['--a'], percent: 12.2 },
      );
      const c2 = buildColorInfo(
        { r: 12, g: 106, b: 219, a: 1 },
        { count: 2, sources: ['b.css'], variables: ['--b'], percent: 8.3 },
      );
      const c2Alpha = buildColorInfo({ r: 12, g: 106, b: 219, a: 0.4 }, { count: 1 });
      const c3 = buildColorInfo({ r: 250, g: 20, b: 40, a: 1 }, { count: 1 });

      expect(deduplicateColors([c1, c2, c3], 0)).toHaveLength(3);

      const merged = deduplicateColors([c1, c2, c2Alpha, c3], 0.03);
      expect(merged).toHaveLength(3);
      expect(merged[0].count).toBe(6);
      expect(merged[0].sources).toEqual(['a.css', 'b.css']);
      expect(merged[0].variables).toEqual(['--a', '--b']);
      expect(merged[0].percent).toBe(20.5);

      const dark = buildColorInfo({ r: 15, g: 15, b: 15, a: 1 }, { count: 1 });
      const neutral = buildColorInfo({ r: 180, g: 180, b: 180, a: 1 }, { count: 5 });
      const vividRed = buildColorInfo({ r: 230, g: 30, b: 30, a: 1 }, { count: 2 });
      const vividBlue = buildColorInfo({ r: 20, g: 90, b: 230, a: 1 }, { count: 3 });

      expect(sortColors([dark, neutral, vividRed, vividBlue], 'frequency')[0].hex).toBe(
        neutral.hex,
      );
      expect(sortColors([dark, neutral, vividRed, vividBlue], 'lightness')[0].hex).toBe(dark.hex);
      const byChroma = sortColors([dark, neutral, vividRed, vividBlue], 'chroma');
      expect(byChroma.slice(0, 2).map((c) => c.hex)).toEqual([vividRed.hex, vividBlue.hex]);
      expect(byChroma[0].oklch.c).toBeGreaterThanOrEqual(byChroma[1].oklch.c);
      expect(byChroma[1].oklch.c).toBeGreaterThan(byChroma[2].oklch.c);
      expect(sortColors([dark, neutral, vividRed, vividBlue], 'contrast')[0].hex).toBe(dark.hex);

      // Hue sort places chromatic colors before neutrals
      const byHue = sortColors([neutral, vividBlue, dark, vividRed], 'hue');
      expect(byHue[0].hex).toBe(vividRed.hex);
      expect(byHue[1].hex).toBe(vividBlue.hex);
      expect(byHue[2].hex).toBe(dark.hex);
      expect(byHue[3].hex).toBe(neutral.hex);
    });
  });
});
