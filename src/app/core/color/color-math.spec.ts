import {
  apcaContrast,
  buildColorInfo,
  contrastRatio,
  deduplicateColors,
  evaluateContrast,
  findClosestTailwind,
  formatHex,
  formatOklch,
  generateHarmony,
  oklchToRgb,
  parseColor,
  rgbToOklch,
  simulateCvd,
  suggestAccessibleColor,
} from './color-math';
import { HarmonyMode } from './color.models';

describe('color-math', () => {
  it('parses CSS Color 4 notations accurately', () => {
    expect(parseColor('#0969da')).toEqual({ r: 9, g: 105, b: 218, a: 1 });
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('rgba(129, 139, 152, 0.12)')).toEqual({ r: 129, g: 139, b: 152, a: 0.12 });
    expect(parseColor('rgb(31 35 40 / 50%)')).toEqual({ r: 31, g: 35, b: 40, a: 0.5 });
    expect(parseColor('hsl(212 92% 45%)')).toEqual({ r: 9, g: 108, b: 220, a: 1 });
    expect(parseColor('rebeccapurple')).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(parseColor('transparent')).toBeNull();

    const oklchParsed = parseColor('oklch(53.99% 0.191 257.48)');
    expect(oklchParsed).not.toBeNull();
    expect(Math.abs(oklchParsed!.r - 9)).toBeLessThanOrEqual(1);
    expect(Math.abs(oklchParsed!.g - 105)).toBeLessThanOrEqual(1);
    expect(Math.abs(oklchParsed!.b - 218)).toBeLessThanOrEqual(1);
    expect(formatHex({ r: 9, g: 105, b: 218, a: 1 })).toBe('#0969da');
  });

  it('roundtrips sRGB -> OKLCH -> sRGB with sub-1-channel accuracy', () => {
    const samples = ['#0969da', '#ff98bb', '#ba1650', '#056c5c', '#1f2328', '#ffffff', '#000000'];
    for (const hex of samples) {
      const rgb = parseColor(hex)!;
      const oklch = rgbToOklch(rgb);
      const back = oklchToRgb(oklch.l, oklch.c, oklch.h, oklch.a);
      expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(1);
    }
    expect(formatOklch(rgbToOklch({ r: 255, g: 255, b: 255, a: 1 }))).toBe('oklch(100% 0 0)');
  });

  it('matches exact and closest Tailwind colors', () => {
    const exact = findClosestTailwind(parseColor('#3b82f6')!);
    expect(exact.name).toBe('blue-500');
    expect(exact.exact).toBe(true);

    const near = findClosestTailwind(parseColor('#0969da')!);
    expect(near.name).toContain('blue');
  });

  it('computes WCAG 2.1 contrast, APCA Lc, and accessible auto-fix suggestions', () => {
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const white = { r: 255, g: 255, b: 255, a: 1 };
    expect(contrastRatio(black, white)).toBeCloseTo(21, 1);
    expect(Math.abs(apcaContrast(black, white))).toBeGreaterThan(100);

    const low = parseColor('#9ca3af')!;
    const evalLow = evaluateContrast(low, white);
    expect(evalLow.aaNormal).toBe(false);

    const fixed = suggestAccessibleColor(low, white, 4.5);
    expect(fixed).not.toBeNull();
    expect(contrastRatio(parseColor(fixed!)!, white)).toBeGreaterThanOrEqual(4.5);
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
      for (const hex of result) {
        expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('simulates CVD modes and merges similar colors in OKLab', () => {
    const red = { r: 220, g: 38, b: 38, a: 1 };
    const mono = simulateCvd(red, 'achromatopsia');
    expect(mono.r).toBe(mono.g);
    expect(mono.g).toBe(mono.b);

    const c1 = buildColorInfo({ r: 10, g: 105, b: 218, a: 1 }, { count: 4 });
    const c2 = buildColorInfo({ r: 12, g: 106, b: 219, a: 1 }, { count: 2 });
    const c3 = buildColorInfo({ r: 250, g: 20, b: 40, a: 1 }, { count: 1 });
    const merged = deduplicateColors([c1, c2, c3], 0.03);
    expect(merged).toHaveLength(2);
    expect(merged[0].count).toBe(6);
  });
});
