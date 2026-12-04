import { unzipSync } from 'fflate';
import { AnalysisResult, ColorInfo, Rgba } from '../color/color.models';
import { buildColorInfo, formatHex, parseColor } from '../color/color-math';
import { exportPaletteCode, parseAseBinary } from '../color/color-export';
import { extractFromPlainCode, extractFromWebContent } from './css-extractor';
import { extractPaletteFromPixels, imageToPixelData } from './image-extractor';
import { extractColorsFromPdf } from './pdf-extractor';

export interface WebsiteFetchResult {
  readonly finalUrl: string;
  readonly title: string;
  readonly html: string;
  readonly stylesheets: readonly { url: string; css: string }[];
  readonly themeColor?: string | null;
  readonly warnings: readonly string[];
}

export interface FileInputPayload {
  readonly name: string;
  readonly mime: string;
  readonly bytes: Uint8Array;
}

const textDecoder = new TextDecoder('utf-8', { fatal: false });

export function analyzeWebsitePayload(payload: WebsiteFetchResult): AnalysisResult {
  const extracted = extractFromWebContent({
    html: payload.html,
    stylesheets: payload.stylesheets,
    themeColor: payload.themeColor,
    sourceLabel: payload.finalUrl,
  });

  const codeBundle = exportPaletteCode(
    extracted.colors,
    extracted.cssVariables,
    'css',
    payload.title,
  );

  return {
    title: payload.title || payload.finalUrl,
    sourceType: 'url',
    sourceLabel: payload.finalUrl,
    analyzedAt: Date.now(),
    colors: extracted.colors,
    cssVariables: extracted.cssVariables,
    rawCode: codeBundle.code,
    rawCodeLanguage: 'CSS',
    warnings: payload.warnings,
    totalMatches: extracted.totalMatches,
  };
}

export function analyzePastedCode(code: string, label = 'Pasted Code'): AnalysisResult {
  const extracted = extractFromPlainCode(code, label);
  const isHtml = /<(?:html|svg|style|div)\b/i.test(code);
  const isJson = code.trim().startsWith('{') || code.trim().startsWith('[');
  return {
    title: label,
    sourceType: isHtml ? 'html' : 'code',
    sourceLabel: label,
    analyzedAt: Date.now(),
    colors: extracted.colors,
    cssVariables: extracted.cssVariables,
    rawCode: code,
    rawCodeLanguage: isHtml ? 'HTML' : isJson ? 'JSON' : 'CSS',
    warnings: [],
    totalMatches: extracted.totalMatches,
  };
}

/** Analyzes any supported local or dropped file: PDF, Image, SVG, HTML, CSS, SCSS, JSON, DOCX/PPTX/XLSX/ODT, ASE, GPL. */
export async function analyzeFile(file: FileInputPayload): Promise<AnalysisResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mime = file.mime.toLowerCase();

  // 1. PDF
  if (
    ext === 'pdf' ||
    mime === 'application/pdf' ||
    hasMagic(file.bytes, [0x25, 0x50, 0x44, 0x46])
  ) {
    const pdfRes = await extractColorsFromPdf(file.bytes, file.name);
    const code = exportPaletteCode(pdfRes.colors, [], 'css', file.name).code;
    return {
      title: file.name,
      sourceType: 'pdf',
      sourceLabel: `${file.name} (${pdfRes.pageCount} ${pdfRes.pageCount === 1 ? 'page' : 'pages'})`,
      analyzedAt: Date.now(),
      colors: pdfRes.colors,
      cssVariables: [],
      rawCode: code,
      rawCodeLanguage: 'CSS',
      warnings: pdfRes.warnings,
      totalMatches: pdfRes.totalMatches,
      previewDataUrl: pdfRes.previewDataUrl,
    };
  }

  // 2. SVG (both vector XML + CSS extraction!)
  if (ext === 'svg' || mime === 'image/svg+xml') {
    const text = textDecoder.decode(file.bytes);
    const extracted = extractFromWebContent({ html: text, sourceLabel: file.name });
    const previewDataUrl = `data:image/svg+xml;base64,${bytesToBase64(file.bytes)}`;
    return {
      title: file.name,
      sourceType: 'svg',
      sourceLabel: file.name,
      analyzedAt: Date.now(),
      colors: extracted.colors,
      cssVariables: extracted.cssVariables,
      rawCode: text,
      rawCodeLanguage: 'HTML',
      warnings: [],
      totalMatches: extracted.totalMatches,
      previewDataUrl,
    };
  }

  // 3. Raster Images (PNG, JPG, WebP, GIF, BMP, AVIF)
  if (
    mime.startsWith('image/') ||
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'].includes(ext)
  ) {
    return analyzeImageBytes(
      file.bytes,
      file.name,
      mime || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    );
  }

  // 4. Adobe Swatch Exchange (.ase)
  if (ext === 'ase' || hasMagic(file.bytes, [0x41, 0x53, 0x45, 0x46])) {
    const swatches = parseAseBinary(file.bytes);
    const colors: ColorInfo[] = [];
    for (const sw of swatches) {
      const rgb = parseColor(sw.hex);
      if (rgb) {
        colors.push(
          buildColorInfo(rgb, {
            count: 1,
            sources: [file.name],
            variables: sw.name ? [sw.name] : [],
          }),
        );
      }
    }
    return {
      title: file.name,
      sourceType: 'palette',
      sourceLabel: `${file.name} (Adobe Swatch Exchange)`,
      analyzedAt: Date.now(),
      colors,
      cssVariables: [],
      rawCode: exportPaletteCode(colors, [], 'css', file.name).code,
      rawCodeLanguage: 'CSS',
      warnings: [],
      totalMatches: colors.length,
    };
  }

  // 5. GIMP Palette (.gpl)
  if (ext === 'gpl') {
    const text = textDecoder.decode(file.bytes);
    const colors = parseGplPalette(text, file.name);
    return {
      title: file.name,
      sourceType: 'palette',
      sourceLabel: `${file.name} (GIMP Palette)`,
      analyzedAt: Date.now(),
      colors,
      cssVariables: [],
      rawCode: text,
      rawCodeLanguage: '',
      warnings: [],
      totalMatches: colors.length,
    };
  }

  // 6. Office ZIP formats (.docx, .pptx, .xlsx, .odt, .odp)
  if (
    ['docx', 'pptx', 'xlsx', 'odt', 'odp'].includes(ext) ||
    hasMagic(file.bytes, [0x50, 0x4b, 0x03, 0x04])
  ) {
    return analyzeOfficeZip(file.bytes, file.name);
  }

  // 7. HTML / CSS / SCSS / LESS / JSON / TXT / MD
  const text = textDecoder.decode(file.bytes);
  if (ext === 'html' || ext === 'htm' || mime === 'text/html') {
    const extracted = extractFromWebContent({ html: text, sourceLabel: file.name });
    return {
      title: file.name,
      sourceType: 'html',
      sourceLabel: file.name,
      analyzedAt: Date.now(),
      colors: extracted.colors,
      cssVariables: extracted.cssVariables,
      rawCode: text,
      rawCodeLanguage: 'HTML',
      warnings: [],
      totalMatches: extracted.totalMatches,
    };
  }

  if (ext === 'css' || ext === 'scss' || ext === 'less' || mime === 'text/css') {
    const extracted = extractFromWebContent({
      stylesheets: [{ url: file.name, css: text }],
      sourceLabel: file.name,
    });
    return {
      title: file.name,
      sourceType: 'css',
      sourceLabel: file.name,
      analyzedAt: Date.now(),
      colors: extracted.colors,
      cssVariables: extracted.cssVariables,
      rawCode: text,
      rawCodeLanguage: 'CSS',
      warnings: [],
      totalMatches: extracted.totalMatches,
    };
  }

  return analyzePastedCode(text, file.name);
}

async function analyzeImageBytes(
  bytes: Uint8Array,
  fileName: string,
  mime: string,
): Promise<AnalysisResult> {
  const dataUrl = `data:${mime};base64,${bytesToBase64(bytes)}`;
  const img = await loadImage(dataUrl);
  const { data, width, height } = imageToPixelData(img, 200);
  const extracted = extractPaletteFromPixels(data, width, height, 12, 'dominant', fileName);

  return {
    title: fileName,
    sourceType: 'image',
    sourceLabel: `${fileName} (${img.naturalWidth}×${img.naturalHeight})`,
    analyzedAt: Date.now(),
    colors: extracted.colors,
    cssVariables: [],
    rawCode: exportPaletteCode(extracted.colors, [], 'css', fileName).code,
    rawCodeLanguage: 'CSS',
    warnings: [],
    totalMatches: extracted.colors.length,
    previewDataUrl: dataUrl,
  };
}

/** Extracts colors from OpenXML (.docx/.pptx/.xlsx) & OpenDocument (.odt/.odp) theme and style XML files. */
export function analyzeOfficeZip(bytes: Uint8Array, fileName: string): AnalysisResult {
  const acc = new Map<
    string,
    { rgba: Rgba; count: number; sources: Set<string>; vars: Set<string> }
  >();
  let totalMatches = 0;

  const push = (hexRaw: string, source: string, tokenName?: string) => {
    const hex = hexRaw.startsWith('#') ? hexRaw : `#${hexRaw}`;
    const rgb = parseColor(hex);
    if (!rgb) return;
    const key = formatHex(rgb);
    let entry = acc.get(key);
    if (!entry) {
      entry = { rgba: rgb, count: 0, sources: new Set(), vars: new Set() };
      acc.set(key, entry);
    }
    entry.count++;
    if (entry.sources.size < 8) entry.sources.add(source);
    if (tokenName && entry.vars.size < 8) entry.vars.add(tokenName);
    totalMatches++;
  };

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter: (f) => /\.(xml|rels)$/i.test(f.name) && f.originalSize <= 8 * 1024 * 1024,
    });
  } catch {
    throw new Error(`Could not unpack archive "${fileName}".`);
  }

  for (const [entryPath, data] of Object.entries(entries)) {
    const xml = textDecoder.decode(data);
    const shortPart = entryPath.split('/').pop() ?? entryPath;

    // OpenXML Theme named slots: <a:accent1><a:srgbClr val="4472C4"/></a:accent1>
    const themeSlotRe =
      /<a:(dk1|lt1|dk2|lt2|accent[1-6]|hlink|folHlink)>[\s\S]*?(?:val|lastClr)="([0-9A-Fa-f]{6})"/g;
    let tm: RegExpExecArray | null;
    while ((tm = themeSlotRe.exec(xml)) !== null) {
      push(tm[2], `theme:${shortPart}`, `--office-${tm[1]}`);
    }

    // OpenXML srgbClr / w:color / w:fill / w:shd / rgb attributes
    const ooxmlColorRe =
      /(?:srgbClr[^>]*\bval|w:(?:color|fill|shd)[^>]*\b(?:val|fill|color)|rgb)="([0-9A-Fa-f]{6,8})"/g;
    let om: RegExpExecArray | null;
    while ((om = ooxmlColorRe.exec(xml)) !== null) {
      const hex6 = om[1].length === 8 ? om[1].slice(2) : om[1];
      push(hex6, shortPart);
    }

    // OpenDocument (.odt/.odp) hex colors in styles.xml & content.xml
    const odfRe = /(?:color|background-color|fill-color|stroke-color)="(#[0-9A-Fa-f]{6})"/g;
    let dm: RegExpExecArray | null;
    while ((dm = odfRe.exec(xml)) !== null) {
      push(dm[1], shortPart);
    }
  }

  const colors = Array.from(acc.values())
    .sort((a, b) => b.count - a.count)
    .map((e) =>
      buildColorInfo(e.rgba, {
        count: e.count,
        sources: Array.from(e.sources),
        variables: Array.from(e.vars),
      }),
    );

  return {
    title: fileName,
    sourceType: 'office',
    sourceLabel: `${fileName} (Document Theme & Colors)`,
    analyzedAt: Date.now(),
    colors,
    cssVariables: [],
    rawCode: exportPaletteCode(colors, [], 'css', fileName).code,
    rawCodeLanguage: 'CSS',
    warnings: [],
    totalMatches,
  };
}

export function parseGplPalette(text: string, sourceLabel: string): ColorInfo[] {
  const lines = text.split(/\r?\n/);
  const out: ColorInfo[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || /^(GIMP|Name:|Columns:)/i.test(trimmed)) continue;
    const m = /^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})(?:\s+(.*))?$/.exec(trimmed);
    if (!m) continue;
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      const name = m[4]?.trim();
      out.push(
        buildColorInfo(
          { r, g, b, a: 1 },
          { count: 1, sources: [sourceLabel], variables: name ? [name] : [] },
        ),
      );
    }
  }
  return out;
}

function hasMagic(bytes: Uint8Array, magic: readonly number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((b, i) => bytes[i] === b);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}
