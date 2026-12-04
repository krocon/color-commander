import {
  Cmyk,
  ColorInfo,
  ColorSortMode,
  CvdMode,
  HarmonyMode,
  Hsl,
  Hsv,
  Oklab,
  Oklch,
  Rgba,
  TailwindMatch,
} from './color.models';
import { TAILWIND_PALETTE } from './tailwind-palette';

export const CSS_NAMED_COLORS: Readonly<Record<string, string>> = {
  aliceblue: '#f0f8ff',
  antiquewhite: '#faebd7',
  aqua: '#00ffff',
  aquamarine: '#7fffd4',
  azure: '#f0ffff',
  beige: '#f5f5dc',
  bisque: '#ffe4c4',
  black: '#000000',
  blanchedalmond: '#ffebcd',
  blue: '#0000ff',
  blueviolet: '#8a2be2',
  brown: '#a52a2a',
  burlywood: '#deb887',
  cadetblue: '#5f9ea0',
  chartreuse: '#7fff00',
  chocolate: '#d2691e',
  coral: '#ff7f50',
  cornflowerblue: '#6495ed',
  cornsilk: '#fff8dc',
  crimson: '#dc143c',
  cyan: '#00ffff',
  darkblue: '#00008b',
  darkcyan: '#008b8b',
  darkgoldenrod: '#b8860b',
  darkgray: '#a9a9a9',
  darkgreen: '#006400',
  darkgrey: '#a9a9a9',
  darkkhaki: '#bdb76b',
  darkmagenta: '#8b008b',
  darkolivegreen: '#556b2f',
  darkorange: '#ff8c00',
  darkorchid: '#9932cc',
  darkred: '#8b0000',
  darksalmon: '#e9967a',
  darkseagreen: '#8fbc8f',
  darkslateblue: '#483d8b',
  darkslategray: '#2f4f4f',
  darkslategrey: '#2f4f4f',
  darkturquoise: '#00ced1',
  darkviolet: '#9400d3',
  deeppink: '#ff1493',
  deepskyblue: '#00bfff',
  dimgray: '#696969',
  dimgrey: '#696969',
  dodgerblue: '#1e90ff',
  firebrick: '#b22222',
  floralwhite: '#fffaf0',
  forestgreen: '#228b22',
  fuchsia: '#ff00ff',
  gainsboro: '#dcdcdc',
  ghostwhite: '#f8f8ff',
  gold: '#ffd700',
  goldenrod: '#daa520',
  gray: '#808080',
  green: '#008000',
  greenyellow: '#adff2f',
  grey: '#808080',
  honeydew: '#f0fff0',
  hotpink: '#ff69b4',
  indianred: '#cd5c5c',
  indigo: '#4b0082',
  ivory: '#fffff0',
  khaki: '#f0e68c',
  lavender: '#e6e6fa',
  lavenderblush: '#fff0f5',
  lawngreen: '#7cfc00',
  lemonchiffon: '#fffacd',
  lightblue: '#add8e6',
  lightcoral: '#f08080',
  lightcyan: '#e0ffff',
  lightgoldenrodyellow: '#fafad2',
  lightgray: '#d3d3d3',
  lightgreen: '#90ee90',
  lightgrey: '#d3d3d3',
  lightpink: '#ffb6c1',
  lightsalmon: '#ffa07a',
  lightseagreen: '#20b2aa',
  lightskyblue: '#87cefa',
  lightslategray: '#778899',
  lightslategrey: '#778899',
  lightsteelblue: '#b0c4de',
  lightyellow: '#ffffe0',
  lime: '#00ff00',
  limegreen: '#32cd32',
  linen: '#faf0e6',
  magenta: '#ff00ff',
  maroon: '#800000',
  mediumaquamarine: '#66cdaa',
  mediumblue: '#0000cd',
  mediumorchid: '#ba55d3',
  mediumpurple: '#9370db',
  mediumseagreen: '#3cb371',
  mediumslateblue: '#7b68ee',
  mediumspringgreen: '#00fa9a',
  mediumturquoise: '#48d1cc',
  mediumvioletred: '#c71585',
  midnightblue: '#191970',
  mintcream: '#f5fffa',
  mistyrose: '#ffe4e1',
  moccasin: '#ffe4b5',
  navajowhite: '#ffdead',
  navy: '#000080',
  oldlace: '#fdf5e6',
  olive: '#808000',
  olivedrab: '#6b8e23',
  orange: '#ffa500',
  orangered: '#ff4500',
  orchid: '#da70d6',
  palegoldenrod: '#eee8aa',
  palegreen: '#98fb98',
  paleturquoise: '#afeeee',
  palevioletred: '#db7093',
  papayawhip: '#ffefd5',
  peachpuff: '#ffdab9',
  peru: '#cd853f',
  pink: '#ffc0cb',
  plum: '#dda0dd',
  powderblue: '#b0e0e6',
  purple: '#800080',
  rebeccapurple: '#663399',
  red: '#ff0000',
  rosybrown: '#bc8f8f',
  royalblue: '#4169e1',
  saddlebrown: '#8b4513',
  salmon: '#fa8072',
  sandybrown: '#f4a460',
  seagreen: '#2e8b57',
  seashell: '#fff5ee',
  sienna: '#a0522d',
  silver: '#c0c0c0',
  skyblue: '#87ceeb',
  slateblue: '#6a5acd',
  slategray: '#708090',
  slategrey: '#708090',
  snow: '#fffafa',
  springgreen: '#00ff7f',
  steelblue: '#4682b4',
  tan: '#d2b48c',
  teal: '#008080',
  thistle: '#d8bfd8',
  tomato: '#ff6347',
  turquoise: '#40e0d0',
  violet: '#ee82ee',
  wheat: '#f5deb3',
  white: '#ffffff',
  whitesmoke: '#f5f5f5',
  yellow: '#ffff00',
  yellowgreen: '#9acd32',
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

function srgbToLinear(c: number): number {
  const n = c / 255;
  return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const clamped = clamp(c, 0, 1);
  const s = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(clamp(s * 255, 0, 255));
}

/** Converts sRGB (0..255) to OKLab (Bottosson 2020). */
export function rgbToOklab(r: number, g: number, b: number): Oklab {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Converts OKLab to sRGB (0..255) with gamut clamping. */
export function oklabToRgb(lab: Oklab, alpha = 1): Rgba {
  const l_ = lab.l + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const m_ = lab.l - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const s_ = lab.l - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: linearToSrgb(lr),
    g: linearToSrgb(lg),
    b: linearToSrgb(lb),
    a: clamp(alpha, 0, 1),
  };
}

export function rgbToOklch(rgba: Rgba): Oklch {
  const lab = rgbToOklab(rgba.r, rgba.g, rgba.b);
  const c = Math.hypot(lab.a, lab.b);
  const h = c < 0.00015 ? 0 : normalizeHue((Math.atan2(lab.b, lab.a) * 180) / Math.PI);
  return { l: clamp(lab.l, 0, 1), c, h, a: rgba.a };
}

export function oklchToRgb(l: number, c: number, h: number, a = 1): Rgba {
  const rad = (h * Math.PI) / 180;
  return oklabToRgb({ l: clamp(l, 0, 1), a: c * Math.cos(rad), b: c * Math.sin(rad) }, a);
}

export function oklabDistance(c1: Rgba, c2: Rgba): number {
  const a = rgbToOklab(c1.r, c1.g, c1.b);
  const b = rgbToOklab(c2.r, c2.g, c2.b);
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

export function rgbToHsl(rgba: Rgba): Hsl {
  const r = rgba.r / 255;
  const g = rgba.g / 255;
  const b = rgba.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: normalizeHue(h), s: s * 100, l: l * 100, a: rgba.a };
}

export function hslToRgb(h: number, s: number, l: number, a = 1): Rgba {
  const hh = normalizeHue(h);
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r1: number;
  let g1: number;
  let b1: number;
  if (hh < 60) [r1, g1, b1] = [c, x, 0];
  else if (hh < 120) [r1, g1, b1] = [x, c, 0];
  else if (hh < 180) [r1, g1, b1] = [0, c, x];
  else if (hh < 240) [r1, g1, b1] = [0, x, c];
  else if (hh < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
    a: clamp(a, 0, 1),
  };
}

export function rgbToHsv(rgba: Rgba): Hsv {
  const r = rgba.r / 255;
  const g = rgba.g / 255;
  const b = rgba.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h: normalizeHue(h), s: s * 100, v: v * 100, a: rgba.a };
}

export function hsvToRgb(h: number, s: number, v: number, a = 1): Rgba {
  const hh = normalizeHue(h);
  const ss = clamp(s, 0, 100) / 100;
  const vv = clamp(v, 0, 100) / 100;
  const c = vv * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vv - c;
  let r1: number;
  let g1: number;
  let b1: number;
  if (hh < 60) [r1, g1, b1] = [c, x, 0];
  else if (hh < 120) [r1, g1, b1] = [x, c, 0];
  else if (hh < 180) [r1, g1, b1] = [0, c, x];
  else if (hh < 240) [r1, g1, b1] = [0, x, c];
  else if (hh < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
    a: clamp(a, 0, 1),
  };
}

export function rgbToCmyk(rgba: Rgba): Cmyk {
  const r = rgba.r / 255;
  const g = rgba.g / 255;
  const b = rgba.b / 255;
  const k = 1 - Math.max(r, g, b);
  if (k >= 1 - 1e-6) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  return {
    c: Math.round(((1 - r - k) / (1 - k)) * 100),
    m: Math.round(((1 - g - k) / (1 - k)) * 100),
    y: Math.round(((1 - b - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function cmykToRgb(c: number, m: number, y: number, k: number, a = 1): Rgba {
  const cc = clamp(c, 0, 1);
  const mm = clamp(m, 0, 1);
  const yy = clamp(y, 0, 1);
  const kk = clamp(k, 0, 1);
  return {
    r: Math.round(255 * (1 - cc) * (1 - kk)),
    g: Math.round(255 * (1 - mm) * (1 - kk)),
    b: Math.round(255 * (1 - yy) * (1 - kk)),
    a: clamp(a, 0, 1),
  };
}

function byteToHex(n: number): string {
  return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
}

export function formatHex(rgba: Rgba): string {
  return `#${byteToHex(rgba.r)}${byteToHex(rgba.g)}${byteToHex(rgba.b)}`;
}

export function formatHexAlpha(rgba: Rgba): string {
  if (rgba.a >= 0.996) {
    return formatHex(rgba);
  }
  return `${formatHex(rgba)}${byteToHex(rgba.a * 255)}`;
}

export function formatRgb(rgba: Rgba): string {
  const r = Math.round(rgba.r);
  const g = Math.round(rgba.g);
  const b = Math.round(rgba.b);
  if (rgba.a < 0.996) {
    return `rgba(${r}, ${g}, ${b}, ${Number(rgba.a.toFixed(2))})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

export function formatHsl(rgba: Rgba): string {
  const hsl = rgbToHsl(rgba);
  const h = Math.round(hsl.h);
  const s = Math.round(hsl.s);
  const l = Math.round(hsl.l);
  const a = Number(hsl.a.toFixed(2));
  return `hsla(${h}, ${s}%, ${l}%, ${a})`;
}

export function formatOklch(oklch: Oklch): string {
  const trim = (n: number, d: number) =>
    n
      .toFixed(d)
      .replace(/\.?0+$/, '')
      .replace(/^-0$/, '0');
  const l = trim(oklch.l * 100, 2);
  const c = trim(oklch.c, 3);
  const h = trim(oklch.h, 2);
  if (oklch.a < 0.996) {
    return `oklch(${l}% ${c} ${h} / ${trim(oklch.a * 100, 1)}%)`;
  }
  return `oklch(${l}% ${c} ${h})`;
}

export function formatCmyk(rgba: Rgba): string {
  const { c, m, y, k } = rgbToCmyk(rgba);
  return `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
}

function parseAlpha(raw: string | undefined): number {
  if (!raw) return 1;
  const s = raw.trim();
  if (s.endsWith('%')) {
    const v = parseFloat(s.slice(0, -1));
    return Number.isFinite(v) ? clamp(v / 100, 0, 1) : 1;
  }
  const v = parseFloat(s);
  return Number.isFinite(v) ? clamp(v, 0, 1) : 1;
}

function parseAngle(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  let v: number;
  if (s.endsWith('deg')) v = parseFloat(s.slice(0, -3));
  else if (s.endsWith('turn')) v = parseFloat(s.slice(0, -4)) * 360;
  else if (s.endsWith('grad')) v = parseFloat(s.slice(0, -4)) * 0.9;
  else if (s.endsWith('rad')) v = (parseFloat(s.slice(0, -3)) * 180) / Math.PI;
  else v = parseFloat(s);
  return Number.isFinite(v) ? v : null;
}

function splitCssArgs(body: string, expectedMain = 3): { parts: string[]; alpha?: string } {
  const slashIdx = body.indexOf('/');
  const main = (slashIdx >= 0 ? body.slice(0, slashIdx) : body).trim();
  const alpha = slashIdx >= 0 ? body.slice(slashIdx + 1).trim() : undefined;
  const parts = main.includes(',')
    ? main
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    : main.split(/\s+/).filter(Boolean);
  if (!alpha && parts.length === expectedMain + 1) {
    return { parts: parts.slice(0, expectedMain), alpha: parts[expectedMain] };
  }
  return { parts, alpha };
}

/** Parses any CSS Color 4 string (hex, rgb/rgba, hsl/hsla, hwb, oklch, oklab, color(display-p3), named). */
export function parseColor(input: string): Rgba | null {
  const s = input.trim().toLowerCase();
  if (!s || s === 'transparent' || s === 'inherit' || s === 'initial' || s === 'currentcolor') {
    return null;
  }

  // Named CSS colors
  const named = CSS_NAMED_COLORS[s];
  if (named) {
    return parseHex(named);
  }

  // Hex
  if (s.startsWith('#')) {
    return parseHex(s);
  }

  // Functional notation
  const fnMatch = /^([a-z0-9-]+)\((.+)\)$/.exec(s);
  if (!fnMatch) {
    return null;
  }
  const fn = fnMatch[1];
  const body = fnMatch[2].trim();

  if (fn === 'rgb' || fn === 'rgba') {
    const { parts, alpha } = splitCssArgs(body);
    if (parts.length !== 3) return null;
    const nums = parts.map((p) => {
      if (p.endsWith('%')) {
        return (parseFloat(p.slice(0, -1)) / 100) * 255;
      }
      return parseFloat(p);
    });
    if (nums.some((n) => !Number.isFinite(n))) return null;
    return {
      r: Math.round(clamp(nums[0], 0, 255)),
      g: Math.round(clamp(nums[1], 0, 255)),
      b: Math.round(clamp(nums[2], 0, 255)),
      a: parseAlpha(alpha),
    };
  }

  if (fn === 'hsl' || fn === 'hsla') {
    const { parts, alpha } = splitCssArgs(body);
    if (parts.length !== 3) return null;
    const h = parseAngle(parts[0]);
    const sat = parseFloat(parts[1]);
    const light = parseFloat(parts[2]);
    if (h === null || !Number.isFinite(sat) || !Number.isFinite(light)) return null;
    return hslToRgb(h, sat, light, parseAlpha(alpha));
  }

  if (fn === 'hwb') {
    const { parts, alpha } = splitCssArgs(body);
    if (parts.length !== 3) return null;
    const h = parseAngle(parts[0]);
    const w = parseFloat(parts[1]) / 100;
    const bl = parseFloat(parts[2]) / 100;
    if (h === null || !Number.isFinite(w) || !Number.isFinite(bl)) return null;
    const pure = hslToRgb(h, 100, 50, 1);
    const sum = w + bl;
    if (sum >= 1) {
      const gray = Math.round((w / sum) * 255);
      return { r: gray, g: gray, b: gray, a: parseAlpha(alpha) };
    }
    const factor = 1 - w - bl;
    return {
      r: Math.round(pure.r * factor + w * 255),
      g: Math.round(pure.g * factor + w * 255),
      b: Math.round(pure.b * factor + w * 255),
      a: parseAlpha(alpha),
    };
  }

  if (fn === 'oklch') {
    const { parts, alpha } = splitCssArgs(body);
    if (parts.length !== 3) return null;
    const lRaw = parts[0];
    const l = lRaw.endsWith('%') ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
    const cRaw = parts[1];
    const c = cRaw.endsWith('%') ? (parseFloat(cRaw) / 100) * 0.4 : parseFloat(cRaw);
    const h = parts[2] === 'none' ? 0 : parseAngle(parts[2]);
    if (!Number.isFinite(l) || !Number.isFinite(c) || h === null) return null;
    return oklchToRgb(l, c, h, parseAlpha(alpha));
  }

  if (fn === 'oklab') {
    const { parts, alpha } = splitCssArgs(body);
    if (parts.length !== 3) return null;
    const l = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
    const aVal = parts[1].endsWith('%') ? (parseFloat(parts[1]) / 100) * 0.4 : parseFloat(parts[1]);
    const bVal = parts[2].endsWith('%') ? (parseFloat(parts[2]) / 100) * 0.4 : parseFloat(parts[2]);
    if (!Number.isFinite(l) || !Number.isFinite(aVal) || !Number.isFinite(bVal)) return null;
    return oklabToRgb({ l, a: aVal, b: bVal }, parseAlpha(alpha));
  }

  if (fn === 'color') {
    const { parts, alpha } = splitCssArgs(body, 4);
    if (parts.length < 4) return null;
    const space = parts[0];
    const v1 = parseFloat(parts[1]);
    const v2 = parseFloat(parts[2]);
    const v3 = parseFloat(parts[3]);
    if (!Number.isFinite(v1) || !Number.isFinite(v2) || !Number.isFinite(v3)) return null;
    if (space === 'srgb') {
      return {
        r: Math.round(clamp(v1, 0, 1) * 255),
        g: Math.round(clamp(v2, 0, 1) * 255),
        b: Math.round(clamp(v3, 0, 1) * 255),
        a: parseAlpha(alpha),
      };
    }
    if (space === 'display-p3') {
      const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      const pr = lin(v1);
      const pg = lin(v2);
      const pb = lin(v3);
      // Display P3 -> Linear sRGB matrix
      const sr = 1.2249401 * pr - 0.2249404 * pg;
      const sg = -0.0420569 * pr + 1.0420571 * pg;
      const sb = -0.0196376 * pr - 0.0786361 * pg + 1.0982735 * pb;
      return {
        r: linearToSrgb(sr),
        g: linearToSrgb(sg),
        b: linearToSrgb(sb),
        a: parseAlpha(alpha),
      };
    }
  }

  return null;
}

export function parseHex(raw: string): Rgba | null {
  const clean = raw.trim().replace(/^#/, '');
  if (!/^[0-9a-f]+$/i.test(clean)) return null;
  if (clean.length === 3 || clean.length === 4) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    const a = clean.length === 4 ? parseInt(clean[3] + clean[3], 16) / 255 : 1;
    return { r, g, b, a };
  }
  if (clean.length === 6 || clean.length === 8) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }
  return null;
}

// Precomputed OKLab entries for Tailwind matching
interface TailwindIndexed {
  readonly name: string;
  readonly hex: string;
  readonly lab: Oklab;
}

let tailwindIndexCache: readonly TailwindIndexed[] | null = null;

function getTailwindIndex(): readonly TailwindIndexed[] {
  if (!tailwindIndexCache) {
    tailwindIndexCache = Object.entries(TAILWIND_PALETTE).map(([name, hex]) => {
      const rgb = parseHex(hex)!;
      return { name, hex, lab: rgbToOklab(rgb.r, rgb.g, rgb.b) };
    });
  }
  return tailwindIndexCache;
}

export function findClosestTailwind(rgba: Rgba): TailwindMatch {
  const hex = formatHex(rgba);
  const lab = rgbToOklab(rgba.r, rgba.g, rgba.b);
  let best = getTailwindIndex()[0];
  let bestDist = Infinity;

  for (const entry of getTailwindIndex()) {
    if (entry.hex === hex) {
      return { name: entry.name, hex: entry.hex, exact: true, deltaE: 0 };
    }
    const d = Math.hypot(lab.l - entry.lab.l, lab.a - entry.lab.a, lab.b - entry.lab.b);
    if (d < bestDist) {
      bestDist = d;
      best = entry;
    }
  }
  return {
    name: best.name,
    hex: best.hex,
    exact: bestDist < 0.002,
    deltaE: Number((bestDist * 100).toFixed(1)),
  };
}

/** WCAG 2.1 relative luminance (0..1). */
export function relativeLuminance(rgba: Rgba): number {
  return (
    0.2126 * srgbToLinear(rgba.r) + 0.7152 * srgbToLinear(rgba.g) + 0.0722 * srgbToLinear(rgba.b)
  );
}

/** WCAG 2.1 contrast ratio (1..21). */
export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ContrastEvaluation {
  readonly ratio: number;
  readonly apcaLc: number;
  readonly aaNormal: boolean;
  readonly aaaNormal: boolean;
  readonly aaLarge: boolean;
  readonly aaaLarge: boolean;
  readonly uiComponents: boolean;
  readonly grade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
}

/** APCA (Accessible Perceptual Contrast Algorithm, W3C WCAG 3 draft 0.0.98G-4g). */
export function apcaContrast(fg: Rgba, bg: Rgba): number {
  const yOf = (c: Rgba) =>
    0.2126729 * Math.pow(c.r / 255, 2.4) +
    0.7151522 * Math.pow(c.g / 255, 2.4) +
    0.072175 * Math.pow(c.b / 255, 2.4);
  const softClamp = (y: number) => (y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414));
  const txtY = softClamp(yOf(fg));
  const bgY = softClamp(yOf(bg));

  if (Math.abs(bgY - txtY) < 0.0005) return 0;

  let sapc: number;
  if (bgY > txtY) {
    sapc = (Math.pow(bgY, 0.56) - Math.pow(txtY, 0.57)) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    sapc = (Math.pow(bgY, 0.65) - Math.pow(txtY, 0.62)) * 1.14;
    return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
}

export function evaluateContrast(fg: Rgba, bg: Rgba): ContrastEvaluation {
  const ratio = contrastRatio(fg, bg);
  const apcaLc = Math.round(apcaContrast(fg, bg));
  const aaaNormal = ratio >= 7;
  const aaNormal = ratio >= 4.5;
  const aaaLarge = ratio >= 4.5;
  const aaLarge = ratio >= 3;
  const uiComponents = ratio >= 3;
  const grade = aaaNormal ? 'AAA' : aaNormal ? 'AA' : aaLarge ? 'AA Large' : 'Fail';
  return { ratio, apcaLc, aaNormal, aaaNormal, aaLarge, aaaLarge, uiComponents, grade };
}

/** Adjusts `target`'s OKLCH lightness while keeping its hue/chroma as close as possible to hit `minRatio` against `anchor`. */
export function suggestAccessibleColor(target: Rgba, anchor: Rgba, minRatio = 4.5): string | null {
  if (contrastRatio(target, anchor) >= minRatio) {
    return formatHex(target);
  }
  const oklch = rgbToOklch(target);
  const anchorLum = relativeLuminance(anchor);
  // Try moving away from anchor luminance first, then the opposite direction
  const directions = anchorLum > 0.3 ? [-1, 1] : [1, -1];
  for (const dir of directions) {
    let best: string | null = null;
    for (let step = 1; step <= 100; step++) {
      const candidateL = clamp(oklch.l + dir * (step / 100), 0, 1);
      const rgb = oklchToRgb(candidateL, oklch.c, oklch.h, 1);
      if (contrastRatio(rgb, anchor) >= minRatio) {
        best = formatHex(rgb);
        break;
      }
    }
    if (best) return best;
  }
  return anchorLum > 0.3 ? '#000000' : '#ffffff';
}

/** Generates a 5-color palette from a base color using Adobe Color-style harmony rules. */
export function generateHarmony(baseHex: string, mode: HarmonyMode): string[] {
  const rgb = parseColor(baseHex) ?? { r: 9, g: 105, b: 218, a: 1 };
  const hsv = rgbToHsv(rgb);
  const { h, s, v } = hsv;
  const mk = (hh: number, ss: number, vv: number) =>
    formatHex(hsvToRgb(normalizeHue(hh), clamp(ss, 4, 100), clamp(vv, 8, 100), 1));

  switch (mode) {
    case 'analogous':
      return [
        mk(h - 32, s, clamp(v * 0.92, 18, 96)),
        mk(h - 16, clamp(s * 0.95, 10, 100), v),
        formatHex(rgb),
        mk(h + 16, clamp(s * 0.95, 10, 100), v),
        mk(h + 32, s, clamp(v * 0.92, 18, 96)),
      ];
    case 'monochromatic':
      return [
        mk(h, clamp(s * 0.35, 6, 95), clamp(v + 28, 35, 98)),
        mk(h, clamp(s * 0.65, 10, 98), clamp(v + 14, 25, 95)),
        formatHex(rgb),
        mk(h, clamp(s * 1.08, 12, 100), clamp(v * 0.72, 15, 85)),
        mk(h, clamp(s * 1.12, 12, 100), clamp(v * 0.45, 10, 65)),
      ];
    case 'triad':
      return [
        mk(h, clamp(s * 0.72, 10, 95), clamp(v + 15, 25, 98)),
        mk(h + 120, s, v),
        formatHex(rgb),
        mk(h + 120, clamp(s * 0.8, 10, 95), clamp(v * 0.7, 18, 88)),
        mk(h + 240, s, v),
      ];
    case 'complementary':
      return [
        mk(h, clamp(s * 0.55, 8, 92), clamp(v + 20, 30, 98)),
        mk(h, s, clamp(v * 0.72, 18, 88)),
        formatHex(rgb),
        mk(h + 180, clamp(s * 0.85, 10, 98), clamp(v * 0.88, 22, 95)),
        mk(h + 180, s, v),
      ];
    case 'split-complementary':
      return [
        mk(h + 150, s, clamp(v * 0.88, 20, 95)),
        mk(h, clamp(s * 0.65, 10, 92), clamp(v + 16, 30, 97)),
        formatHex(rgb),
        mk(h + 150, clamp(s * 0.8, 10, 95), v),
        mk(h + 210, s, v),
      ];
    case 'double-split':
      return [
        mk(h - 28, s, clamp(v * 0.9, 20, 96)),
        mk(h + 28, s, clamp(v * 0.92, 20, 96)),
        formatHex(rgb),
        mk(h + 152, s, clamp(v * 0.9, 20, 96)),
        mk(h + 208, s, clamp(v * 0.9, 20, 96)),
      ];
    case 'square':
      return [
        mk(h + 90, s, v),
        mk(h + 180, s, v),
        formatHex(rgb),
        mk(h + 270, s, v),
        mk(h, clamp(s * 0.45, 6, 85), clamp(v + 18, 30, 96)),
      ];
    case 'compound':
      return [
        mk(h + 28, clamp(s * 0.85, 12, 96), clamp(v * 0.85, 22, 92)),
        mk(h + 155, clamp(s * 0.65, 10, 90), clamp(v + 14, 30, 96)),
        formatHex(rgb),
        mk(h + 175, s, clamp(v * 0.78, 20, 90)),
        mk(h - 22, clamp(s * 0.55, 10, 88), clamp(v + 20, 35, 97)),
      ];
    case 'shades':
      return [
        mk(h, s, clamp(v * 0.25, 10, 35)),
        mk(h, s, clamp(v * 0.5, 18, 55)),
        formatHex(rgb),
        mk(h, s, clamp(v * 0.78, 28, 82)),
        mk(h, clamp(s * 0.85, 8, 95), clamp(v * 1.15, 45, 98)),
      ];
    case 'custom':
    default:
      return [
        mk(h - 40, clamp(s * 0.85, 12, 95), clamp(v * 0.85, 22, 94)),
        mk(h + 140, clamp(s * 0.7, 10, 95), clamp(v + 10, 28, 96)),
        formatHex(rgb),
        mk(h + 185, clamp(s * 0.9, 12, 98), clamp(v * 0.9, 22, 95)),
        mk(h + 45, clamp(s * 0.45, 6, 80), clamp(v + 18, 35, 96)),
      ];
  }
}

/** Simulates color vision deficiency (Viénot 1999 / Machado matrices in linear RGB). */
export function simulateCvd(rgba: Rgba, mode: CvdMode): Rgba {
  if (mode === 'none') return rgba;
  const r = srgbToLinear(rgba.r);
  const g = srgbToLinear(rgba.g);
  const b = srgbToLinear(rgba.b);
  let nr = r;
  let ng = g;
  let nb = b;

  switch (mode) {
    case 'protanopia':
      nr = 0.152286 * r + 1.052583 * g - 0.204868 * b;
      ng = 0.114503 * r + 0.786281 * g + 0.099216 * b;
      nb = -0.003882 * r - 0.048116 * g + 1.051998 * b;
      break;
    case 'deuteranopia':
      nr = 0.367322 * r + 0.860646 * g - 0.227968 * b;
      ng = 0.280085 * r + 0.672501 * g + 0.047413 * b;
      nb = -0.01182 * r + 0.04294 * g + 0.968881 * b;
      break;
    case 'tritanopia':
      nr = 1.255528 * r - 0.076749 * g - 0.178779 * b;
      ng = -0.078411 * r + 0.930809 * g + 0.147602 * b;
      nb = 0.004733 * r + 0.691367 * g + 0.3039 * b;
      break;
    case 'achromatopsia': {
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      nr = y;
      ng = y;
      nb = y;
      break;
    }
  }
  return {
    r: linearToSrgb(nr),
    g: linearToSrgb(ng),
    b: linearToSrgb(nb),
    a: rgba.a,
  };
}

export function buildColorInfo(
  rgba: Rgba,
  meta: {
    count?: number;
    sources?: readonly string[];
    variables?: readonly string[];
    percent?: number;
  } = {},
): ColorInfo {
  const hex = formatHex(rgba);
  const hexAlpha = formatHexAlpha(rgba);
  const oklch = rgbToOklch(rgba);
  const lum = relativeLuminance(rgba);
  const white: Rgba = { r: 255, g: 255, b: 255, a: 1 };
  const black: Rgba = { r: 0, g: 0, b: 0, a: 1 };
  const contrastOnWhite = Number(contrastRatio(rgba, white).toFixed(2));
  const contrastOnBlack = Number(contrastRatio(rgba, black).toFixed(2));

  return {
    id: `${hexAlpha}`,
    rgba,
    hex,
    hexAlpha,
    rgbString: formatRgb(rgba),
    hslString: formatHsl(rgba),
    oklch,
    oklchString: formatOklch(oklch),
    cmykString: formatCmyk(rgba),
    luminance: Number(lum.toFixed(4)),
    contrastOnWhite,
    contrastOnBlack,
    bestTextColor: contrastOnBlack >= contrastOnWhite ? '#000000' : '#ffffff',
    tailwind: findClosestTailwind(rgba),
    count: meta.count ?? 1,
    sources: meta.sources ?? [],
    variables: meta.variables ?? [],
    percent: meta.percent,
  };
}

/** Merges perceptually similar colors within `oklabThreshold` (0 = exact only, 0.03 = subtle merge). */
export function deduplicateColors(
  colors: readonly ColorInfo[],
  oklabThreshold: number,
): ColorInfo[] {
  if (oklabThreshold <= 0) {
    return [...colors];
  }
  const sorted = [...colors].sort((a, b) => b.count - a.count);
  const clusters: {
    rep: ColorInfo;
    count: number;
    sources: Set<string>;
    variables: Set<string>;
    percentSum: number;
    hasPercent: boolean;
  }[] = [];

  for (const c of sorted) {
    let matched = false;
    for (const cluster of clusters) {
      const alphaDiff = Math.abs(cluster.rep.rgba.a - c.rgba.a);
      if (alphaDiff < 0.08 && oklabDistance(cluster.rep.rgba, c.rgba) <= oklabThreshold) {
        cluster.count += c.count;
        for (const s of c.sources) cluster.sources.add(s);
        for (const v of c.variables) cluster.variables.add(v);
        if (c.percent !== undefined) {
          cluster.percentSum += c.percent;
          cluster.hasPercent = true;
        }
        matched = true;
        break;
      }
    }
    if (!matched) {
      clusters.push({
        rep: c,
        count: c.count,
        sources: new Set(c.sources),
        variables: new Set(c.variables),
        percentSum: c.percent ?? 0,
        hasPercent: c.percent !== undefined,
      });
    }
  }

  return clusters.map((cl) =>
    buildColorInfo(cl.rep.rgba, {
      count: cl.count,
      sources: Array.from(cl.sources).slice(0, 8),
      variables: Array.from(cl.variables).slice(0, 8),
      percent: cl.hasPercent ? Number(cl.percentSum.toFixed(1)) : undefined,
    }),
  );
}

export function sortColors(colors: readonly ColorInfo[], mode: ColorSortMode): ColorInfo[] {
  const list = [...colors];
  switch (mode) {
    case 'frequency':
      return list.sort((a, b) => b.count - a.count || b.oklch.c - a.oklch.c);
    case 'hue':
      return list.sort((a, b) => {
        const aNeutral = a.oklch.c < 0.025;
        const bNeutral = b.oklch.c < 0.025;
        if (aNeutral !== bNeutral) return aNeutral ? 1 : -1;
        if (aNeutral && bNeutral) return a.oklch.l - b.oklch.l;
        return a.oklch.h - b.oklch.h || a.oklch.l - b.oklch.l;
      });
    case 'lightness':
      return list.sort((a, b) => a.oklch.l - b.oklch.l);
    case 'chroma':
      return list.sort((a, b) => b.oklch.c - a.oklch.c || a.oklch.h - b.oklch.h);
    case 'contrast':
      return list.sort(
        (a, b) =>
          Math.max(b.contrastOnWhite, b.contrastOnBlack) -
          Math.max(a.contrastOnWhite, a.contrastOnBlack),
      );
  }
}
