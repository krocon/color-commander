import { ColorInfo, Rgba } from '../color/color.models';
import { buildColorInfo, cmykToRgb, formatHex } from '../color/color-math';
import { extractPaletteFromPixels } from './image-extractor';

const WORKER_PATH = 'pdfjs/pdf.worker.min.mjs';
const MAX_RENDER_PAGES = 6;
const MAX_OPERATOR_PAGES = 20;

export interface PdfColorExtractionResult {
  readonly colors: readonly ColorInfo[];
  readonly pageCount: number;
  readonly totalMatches: number;
  readonly previewDataUrl?: string;
  readonly warnings: readonly string[];
}

interface VectorAcc {
  rgba: Rgba;
  count: number;
  sources: Set<string>;
}

/**
 * Analyzes a PDF using `pdfjs-dist` with dual extraction:
 * 1. Exact vector paint operators (RGB, CMYK, Gray fill/stroke) from page operator lists.
 * 2. Rendered page pixel quantization for embedded photos, gradients, and ICC profiles.
 */
export async function extractColorsFromPdf(
  bytes: Uint8Array,
  fileName: string,
): Promise<PdfColorExtractionResult> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(WORKER_PATH, document.baseURI).href;
  }

  const task = pdfjs.getDocument({
    data: bytes.slice(),
    useWorkerFetch: false,
    useWasm: false,
    isOffscreenCanvasSupported: false,
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  });

  const warnings: string[] = [];
  const acc = new Map<string, VectorAcc>();
  let totalMatches = 0;
  let previewDataUrl: string | undefined;

  const pushColor = (rgba: Rgba, source: string, weight = 1) => {
    const key = formatHex(rgba);
    let entry = acc.get(key);
    if (!entry) {
      entry = { rgba, count: 0, sources: new Set() };
      acc.set(key, entry);
    }
    entry.count += weight;
    if (entry.sources.size < 8) {
      entry.sources.add(source);
    }
    totalMatches += weight;
  };

  try {
    const doc = await task.promise;
    const pageCount = doc.numPages;
    const OPS = pdfjs.OPS;

    const opLimit = Math.min(pageCount, MAX_OPERATOR_PAGES);
    if (pageCount > MAX_OPERATOR_PAGES) {
      warnings.push(
        `Analyzed vector colors from first ${MAX_OPERATOR_PAGES} of ${pageCount} pages.`,
      );
    }

    for (let pageNum = 1; pageNum <= opLimit; pageNum++) {
      const page = await doc.getPage(pageNum);

      // 1. Exact vector paint operators
      try {
        const opList = await page.getOperatorList();
        for (let i = 0; i < opList.fnArray.length; i++) {
          const fn = opList.fnArray[i];
          const args = opList.argsArray[i];
          if (!args) continue;

          if (fn === OPS.setFillRGBColor || fn === OPS.setStrokeRGBColor) {
            const kind = fn === OPS.setFillRGBColor ? 'Fill RGB' : 'Stroke RGB';
            const rgba = parsePdfRgbArgs(args);
            if (rgba) pushColor(rgba, `PDF p.${pageNum} · ${kind}`);
          } else if (fn === OPS.setFillCMYKColor || fn === OPS.setStrokeCMYKColor) {
            const kind = fn === OPS.setFillCMYKColor ? 'Fill CMYK' : 'Stroke CMYK';
            if (args.length >= 4) {
              const rgba = cmykToRgb(
                Number(args[0]),
                Number(args[1]),
                Number(args[2]),
                Number(args[3]),
              );
              pushColor(rgba, `PDF p.${pageNum} · ${kind}`);
            }
          } else if (fn === OPS.setFillGray || fn === OPS.setStrokeGray) {
            const kind = fn === OPS.setFillGray ? 'Fill Gray' : 'Stroke Gray';
            if (args.length >= 1) {
              const g = Math.round(Math.min(1, Math.max(0, Number(args[0]))) * 255);
              pushColor({ r: g, g, b: g, a: 1 }, `PDF p.${pageNum} · ${kind}`);
            }
          }
        }
      } catch {
        warnings.push(`Could not inspect vector operators on page ${pageNum}.`);
      }

      // 2. Render first pages to canvas for embedded images/gradients + preview thumbnail
      if (pageNum <= MAX_RENDER_PAGES && typeof document !== 'undefined') {
        try {
          const baseViewport = page.getViewport({ scale: 1 });
          const targetWidth = pageNum === 1 ? 640 : 320;
          const scale = Math.min(1.5, targetWidth / Math.max(baseViewport.width, 1));
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            if (pageNum === 1) {
              previewDataUrl = canvas.toDataURL('image/png');
            }
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            const quantized = extractPaletteFromPixels(
              imgData,
              canvas.width,
              canvas.height,
              8,
              'dominant',
              `PDF p.${pageNum} · Render`,
            );
            for (const c of quantized.colors) {
              pushColor(
                c.rgba,
                `PDF p.${pageNum} · Render`,
                Math.max(1, Math.round((c.percent ?? 1) / 2)),
              );
            }
          }
        } catch {
          warnings.push(`Could not render page ${pageNum} pixels.`);
        }
      }

      page.cleanup();
    }

    const colors = Array.from(acc.values())
      .sort((a, b) => b.count - a.count)
      .map((entry) =>
        buildColorInfo(entry.rgba, {
          count: entry.count,
          sources: Array.from(entry.sources),
        }),
      );

    return { colors, pageCount, totalMatches, previewDataUrl, warnings };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Could not analyze PDF "${fileName}": ${msg}`, { cause: err });
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

function parsePdfRgbArgs(args: unknown[]): Rgba | null {
  // Modern pdf.js sometimes passes a single '#rrggbb' string or [r, g, b] in 0..255 or 0..1
  if (args.length === 1 && typeof args[0] === 'string' && args[0].startsWith('#')) {
    const hex = args[0].slice(1);
    if (hex.length === 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
  }
  if (args.length >= 3) {
    const nums = [Number(args[0]), Number(args[1]), Number(args[2])];
    if (nums.some((n) => !Number.isFinite(n))) return null;
    const isNormalized = nums.every((n) => n >= 0 && n <= 1);
    return {
      r: Math.round(isNormalized ? nums[0] * 255 : nums[0]),
      g: Math.round(isNormalized ? nums[1] * 255 : nums[1]),
      b: Math.round(isNormalized ? nums[2] * 255 : nums[2]),
      a: 1,
    };
  }
  return null;
}
