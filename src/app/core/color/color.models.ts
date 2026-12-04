export interface Rgba {
  readonly r: number; // 0..255
  readonly g: number; // 0..255
  readonly b: number; // 0..255
  readonly a: number; // 0..1
}

export interface Oklab {
  readonly l: number;
  readonly a: number;
  readonly b: number;
}

export interface Oklch {
  readonly l: number; // 0..1
  readonly c: number; // 0..~0.4
  readonly h: number; // 0..360
  readonly a: number; // 0..1
}

export interface Hsl {
  readonly h: number; // 0..360
  readonly s: number; // 0..100
  readonly l: number; // 0..100
  readonly a: number; // 0..1
}

export interface Hsv {
  readonly h: number; // 0..360
  readonly s: number; // 0..100
  readonly v: number; // 0..100
  readonly a: number; // 0..1
}

export interface Cmyk {
  readonly c: number; // 0..100
  readonly m: number; // 0..100
  readonly y: number; // 0..100
  readonly k: number; // 0..100
}

export interface TailwindMatch {
  readonly name: string;
  readonly hex: string;
  readonly exact: boolean;
  readonly deltaE: number;
}

export interface ColorInfo {
  readonly id: string;
  readonly rgba: Rgba;
  readonly hex: string;
  readonly hexAlpha: string;
  readonly rgbString: string;
  readonly hslString: string;
  readonly oklch: Oklch;
  readonly oklchString: string;
  readonly cmykString: string;
  readonly luminance: number;
  readonly contrastOnWhite: number;
  readonly contrastOnBlack: number;
  readonly bestTextColor: '#000000' | '#ffffff';
  readonly tailwind: TailwindMatch;
  readonly count: number;
  readonly sources: readonly string[];
  readonly variables: readonly string[];
  readonly percent?: number;
}

export interface CssVariableEntry {
  readonly id: string;
  readonly selector: string;
  readonly name: string;
  readonly rawValue: string;
  readonly resolvedHex: string;
  readonly resolvedRgba: Rgba;
  readonly oklchString: string;
  readonly rgbString: string;
  readonly hslString: string;
  readonly source: string;
  readonly mediaQuery?: string;
}

export type HarmonyMode =
  | 'analogous'
  | 'monochromatic'
  | 'triad'
  | 'complementary'
  | 'split-complementary'
  | 'double-split'
  | 'square'
  | 'compound'
  | 'shades'
  | 'custom';

export type CvdMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

export type ImageMood = 'analyzed' | 'colorful' | 'bright' | 'muted' | 'deep' | 'dark' | 'dominant';

export type ColorSortMode = 'frequency' | 'hue' | 'lightness' | 'chroma' | 'contrast';

export type ExportFormat = 'css' | 'tailwind' | 'scss' | 'tokens-json' | 'html' | 'csv' | 'svg';

export type SourceType =
  'url' | 'pdf' | 'image' | 'svg' | 'css' | 'html' | 'office' | 'palette' | 'code';

export interface AnalysisResult {
  readonly title: string;
  readonly sourceType: SourceType;
  readonly sourceLabel: string;
  readonly analyzedAt: number;
  readonly colors: readonly ColorInfo[];
  readonly cssVariables: readonly CssVariableEntry[];
  readonly rawCode: string;
  readonly rawCodeLanguage: string;
  readonly warnings: readonly string[];
  readonly totalMatches: number;
  readonly previewDataUrl?: string;
}

export interface CuratedPalette {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly colors: readonly string[];
  readonly custom?: boolean;
}

export interface SampledPin {
  readonly id: string;
  readonly x: number; // normalized 0..1
  readonly y: number; // normalized 0..1
  readonly hex: string;
}

export interface GradientStop {
  readonly id: string;
  readonly hex: string;
  readonly position: number; // 0..100
}
