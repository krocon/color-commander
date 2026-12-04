import { extractPaletteFromPixels, locateColorPinsOnImage } from './image-extractor';

function makeQuadrantPixels(w: number, h: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const top = y < h / 2;
      const left = x < w / 2;
      let rgb: [number, number, number];
      if (top && left)
        rgb = [9, 105, 218]; // #0969da
      else if (top && !left)
        rgb = [186, 22, 80]; // #ba1650
      else if (!top && left)
        rgb = [5, 108, 92]; // #056c5c
      else rgb = [255, 152, 187]; // #ff98bb
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }
  return data;
}

describe('image-extractor', () => {
  it('locates analyzed colors accurately in their corresponding image quadrants', () => {
    const w = 60;
    const h = 40;
    const pixels = makeQuadrantPixels(w, h);
    const pins = locateColorPinsOnImage(pixels, w, h, ['#0969da', '#ba1650', '#056c5c', '#ff98bb']);

    expect(pins).toHaveLength(4);
    expect(pins[0].hex).toBe('#0969da');
    expect(pins[0].x).toBeLessThan(0.5);
    expect(pins[0].y).toBeLessThan(0.5);

    expect(pins[1].hex).toBe('#ba1650');
    expect(pins[1].x).toBeGreaterThanOrEqual(0.5);
    expect(pins[1].y).toBeLessThan(0.5);

    expect(pins[2].hex).toBe('#056c5c');
    expect(pins[2].x).toBeLessThan(0.5);
    expect(pins[2].y).toBeGreaterThanOrEqual(0.5);

    expect(pins[3].hex).toBe('#ff98bb');
    expect(pins[3].x).toBeGreaterThanOrEqual(0.5);
    expect(pins[3].y).toBeGreaterThanOrEqual(0.5);
  });

  it('extracts distinct colors with k-means++ from pixel buffer', () => {
    const pixels = makeQuadrantPixels(60, 40);
    const res = extractPaletteFromPixels(pixels, 60, 40, 4, 'colorful', 'quads');
    expect(res.colors).toHaveLength(4);
    expect(res.pins).toHaveLength(4);
  });
});
