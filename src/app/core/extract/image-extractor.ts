import { ColorInfo, ImageMood, Rgba, SampledPin } from '../color/color.models';
import {
  buildColorInfo,
  formatHex,
  oklabDistance,
  parseColor,
  rgbToOklab,
  rgbToOklch,
} from '../color/color-math';

interface PixelSample {
  r: number;
  g: number;
  b: number;
  l: number;
  a: number;
  bb: number;
  x: number;
  y: number;
}

export interface ImageExtractionResult {
  readonly colors: readonly ColorInfo[];
  readonly pins: readonly SampledPin[];
  readonly width: number;
  readonly height: number;
}

/** Downsamples an image onto a small working canvas for crisp, fast color quantization. */
export function imageToPixelData(
  source: HTMLImageElement | HTMLCanvasElement,
  maxDim = 180,
): { data: Uint8ClampedArray; width: number; height: number } {
  const natW =
    source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const natH =
    source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const scale = Math.min(1, maxDim / Math.max(natW, natH, 1));
  const width = Math.max(1, Math.round(natW * scale));
  const height = Math.max(1, Math.round(natH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { data: new Uint8ClampedArray(0), width, height };
  }
  ctx.drawImage(source, 0, 0, width, height);
  return { data: ctx.getImageData(0, 0, width, height).data, width, height };
}

/** Samples the average color around normalized coordinates (nx, ny in 0..1). */
export function samplePixelAt(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  nx: number,
  ny: number,
  radius = 2,
): Rgba {
  const cx = Math.min(width - 1, Math.max(0, Math.round(nx * (width - 1))));
  const cy = Math.min(height - 1, Math.max(0, Math.round(ny * (height - 1))));
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const idx = (py * width + px) * 4;
      if (data[idx + 3] < 20) continue;
      r += data[idx];
      g += data[idx + 1];
      b += data[idx + 2];
      n++;
    }
  }
  if (n === 0) return { r: 128, g: 128, b: 128, a: 1 };
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), a: 1 };
}

/**
 * Extracts `paletteSize` perceptual colors from RGBA pixel data using deterministic k-means++ in OKLab,
 * then scores clusters according to the selected Adobe-style `mood`, also returning sample pin coordinates.
 */
export function extractPaletteFromPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  paletteSize = 5,
  mood: ImageMood = 'dominant',
  sourceLabel = 'image',
): ImageExtractionResult {
  const totalPixels = width * height;
  const stride = Math.max(1, Math.floor(totalPixels / 3200));
  const samples: PixelSample[] = [];

  for (let idx = 0; idx < totalPixels; idx += stride) {
    const o = idx * 4;
    if (data[o + 3] < 128) continue;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const lab = rgbToOklab(r, g, b);
    samples.push({
      r,
      g,
      b,
      l: lab.l,
      a: lab.a,
      bb: lab.b,
      x: (idx % width) / Math.max(1, width - 1),
      y: Math.floor(idx / width) / Math.max(1, height - 1),
    });
  }

  if (samples.length === 0) {
    return { colors: [], pins: [], width, height };
  }

  // Run k-means++ with extra candidate clusters so mood selection has rich options
  const k = Math.min(samples.length, Math.max(paletteSize * 3, 14));
  const centroids: { l: number; a: number; bb: number }[] = [];
  centroids.push({ l: samples[0].l, a: samples[0].a, bb: samples[0].bb });

  // Deterministic farthest-point seeding (no flickering on re-run!)
  while (centroids.length < k) {
    let bestIdx = 0;
    let bestDist = -1;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let minD = Infinity;
      for (const c of centroids) {
        const d = (s.l - c.l) ** 2 + (s.a - c.a) ** 2 + (s.bb - c.bb) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestIdx = i;
      }
    }
    const chosen = samples[bestIdx];
    centroids.push({ l: chosen.l, a: chosen.a, bb: chosen.bb });
  }

  const assignments = new Int32Array(samples.length);
  for (let iter = 0; iter < 10; iter++) {
    let changed = false;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const ct = centroids[c];
        const d = (s.l - ct.l) ** 2 + (s.a - ct.a) ** 2 + (s.bb - ct.bb) ** 2;
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
    }
    if (!changed) break;

    const sumL = new Float64Array(k);
    const sumA = new Float64Array(k);
    const sumB = new Float64Array(k);
    const counts = new Int32Array(k);
    for (let i = 0; i < samples.length; i++) {
      const c = assignments[i];
      sumL[c] += samples[i].l;
      sumA[c] += samples[i].a;
      sumB[c] += samples[i].bb;
      counts[c]++;
    }
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c] = {
          l: sumL[c] / counts[c],
          a: sumA[c] / counts[c],
          bb: sumB[c] / counts[c],
        };
      }
    }
  }

  // Summarize clusters and find the closest real pixel in the image for each cluster (exact pin!)
  interface ClusterSummary {
    rgba: Rgba;
    count: number;
    percent: number;
    pinX: number;
    pinY: number;
    score: number;
  }

  const buckets: {
    sumR: number;
    sumG: number;
    sumB: number;
    count: number;
    items: PixelSample[];
  }[] = Array.from({ length: k }, () => ({ sumR: 0, sumG: 0, sumB: 0, count: 0, items: [] }));

  for (let i = 0; i < samples.length; i++) {
    const b = buckets[assignments[i]];
    b.sumR += samples[i].r;
    b.sumG += samples[i].g;
    b.sumB += samples[i].b;
    b.count++;
    b.items.push(samples[i]);
  }

  const summaries: ClusterSummary[] = [];
  for (let c = 0; c < k; c++) {
    const b = buckets[c];
    if (b.count === 0) continue;
    const rgba: Rgba = {
      r: Math.round(b.sumR / b.count),
      g: Math.round(b.sumG / b.count),
      b: Math.round(b.sumB / b.count),
      a: 1,
    };
    const ct = centroids[c];
    // Find representative pixel closest to centroid (preferring interior pixels slightly for clean pin placement)
    let bestPixel = b.items[0];
    let bestErr = Infinity;
    for (const p of b.items) {
      const colorErr = (p.l - ct.l) ** 2 + (p.a - ct.a) ** 2 + (p.bb - ct.bb) ** 2;
      const edgePenalty = p.x < 0.05 || p.x > 0.95 || p.y < 0.05 || p.y > 0.95 ? 0.002 : 0;
      if (colorErr + edgePenalty < bestErr) {
        bestErr = colorErr + edgePenalty;
        bestPixel = p;
      }
    }

    const oklch = rgbToOklch(rgba);
    const weight = b.count / samples.length;
    const score = scoreForMood(oklch.l, oklch.c, weight, mood);
    summaries.push({
      rgba,
      count: b.count,
      percent: Number((weight * 100).toFixed(1)),
      pinX: bestPixel.x,
      pinY: bestPixel.y,
      score,
    });
  }

  // Greedily pick `paletteSize` distinct colors prioritizing highest mood score + perceptual diversity
  summaries.sort((a, b) => b.score - a.score);
  const picked: ClusterSummary[] = [];
  const minDist = mood === 'dominant' ? 0.04 : 0.065;
  for (const s of summaries) {
    if (picked.length >= paletteSize) break;
    if (picked.every((p) => oklabDistance(p.rgba, s.rgba) >= minDist)) {
      picked.push(s);
    }
  }
  // Top up if the image is nearly monochrome
  for (const s of summaries) {
    if (picked.length >= paletteSize) break;
    if (!picked.includes(s)) {
      picked.push(s);
    }
  }

  const colors = picked.map((p) =>
    buildColorInfo(p.rgba, {
      count: p.count,
      percent: p.percent,
      sources: [`${sourceLabel} (${p.percent}%)`],
    }),
  );

  const pins: SampledPin[] = picked.map((p, idx) => ({
    id: `pin-${idx}`,
    x: p.pinX,
    y: p.pinY,
    hex: formatHex(p.rgba),
  }));

  return { colors, pins, width, height };
}

function scoreForMood(l: number, c: number, weight: number, mood: ImageMood): number {
  const wBoost = Math.pow(weight + 0.01, 0.35);
  switch (mood) {
    case 'colorful':
      return (c * 5.2 + (1 - Math.abs(l - 0.58)) * 0.4) * wBoost;
    case 'bright':
      return (l * 1.8 + c * 3.0) * wBoost;
    case 'muted':
      return (1 - Math.abs(c - 0.055) * 6 + (1 - Math.abs(l - 0.55))) * wBoost;
    case 'deep':
      return (1 - Math.abs(l - 0.35) * 1.8 + c * 3.8) * wBoost;
    case 'dark':
      return ((1 - l) * 2.2 + c * 1.4) * wBoost;
    case 'analyzed':
    case 'dominant':
    default:
      return weight * 10 + c * 0.35;
  }
}

/**
 * Places pins on the pixels of `data` that best match `targetHexes` (e.g. top colors from Analyze),
 * keeping pins spatially separated so they never overlap on the same pixel.
 */
export function locateColorPinsOnImage(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  targetHexes: readonly string[],
): SampledPin[] {
  const targets = targetHexes
    .slice(0, 5)
    .map((h) => parseColor(h))
    .filter((c): c is Rgba => c !== null);

  if (targets.length === 0 || width === 0 || height === 0) {
    return [];
  }

  const totalPixels = width * height;
  const stride = Math.max(1, Math.floor(totalPixels / 4000));
  const placed: SampledPin[] = [];

  for (let tIdx = 0; tIdx < targets.length; tIdx++) {
    const target = targets[tIdx];
    const tLab = rgbToOklab(target.r, target.g, target.b);
    let bestX = 0.2 + tIdx * 0.15;
    let bestY = 0.5;
    let bestHex = formatHex(target);
    let bestScore = Infinity;

    for (let idx = 0; idx < totalPixels; idx += stride) {
      const o = idx * 4;
      if (data[o + 3] < 128) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const lab = rgbToOklab(r, g, b);
      const colorErr = Math.hypot(lab.l - tLab.l, lab.a - tLab.a, lab.b - tLab.b);

      const nx = (idx % width) / Math.max(1, width - 1);
      const ny = Math.floor(idx / width) / Math.max(1, height - 1);

      // Slightly discourage edge pixels and pins directly on top of an already-placed pin
      const edgePenalty = nx < 0.04 || nx > 0.96 || ny < 0.04 || ny > 0.96 ? 0.02 : 0;
      const overlapPenalty = placed.some((p) => Math.hypot(p.x - nx, p.y - ny) < 0.07) ? 0.15 : 0;
      const score = colorErr + edgePenalty + overlapPenalty;

      if (score < bestScore) {
        bestScore = score;
        bestX = nx;
        bestY = ny;
        bestHex = formatHex({ r, g, b, a: 1 });
      }
    }

    placed.push({
      id: `pin-${tIdx}`,
      x: bestX,
      y: bestY,
      hex: bestHex,
    });
  }

  return placed;
}
