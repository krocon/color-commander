import { computed, inject, Injectable, signal } from '@angular/core';
import {
  AnalysisResult,
  ColorInfo,
  ColorSortMode,
  CuratedPalette,
  GradientStop,
} from '../color/color.models';
import { buildGmailHtmlFragment } from '../color/color-export';
import { buildColorInfo, deduplicateColors, parseColor, sortColors } from '../color/color-math';
import { CURATED_PALETTES, SAMPLE_DESIGN_SYSTEM_CSS } from '../data/curated-palettes';
import {
  analyzeFile,
  analyzePastedCode,
  analyzeWebsitePayload,
  FileInputPayload,
  loadImage,
} from '../extract/document-extractor';
import { extractUrlFromShortcutFile } from '../extract/drop-url';
import { extractPaletteFromPixels, imageToPixelData } from '../extract/image-extractor';
import { PlatformService } from '../platform/platform.service';

export type AppSection = 'analyze' | 'wheel' | 'image' | 'gradient' | 'contrast' | 'explore';

const SAVED_PALETTES_KEY = 'color-commander-saved-palettes';

@Injectable({ providedIn: 'root' })
export class PaletteStore {
  private readonly platform = inject(PlatformService);

  readonly activeSection = signal<AppSection>('analyze');
  readonly busy = signal(false);
  readonly busyLabel = signal('');
  readonly error = signal<string | null>(null);
  readonly toast = signal<string>('');

  // Analyze workspace state
  readonly urlInput = signal<string>('');
  readonly analysis = signal<AnalysisResult>(
    analyzePastedCode(SAMPLE_DESIGN_SYSTEM_CSS, 'Sample Design System'),
  );
  readonly sortMode = signal<ColorSortMode>('frequency');
  readonly mergeThreshold = signal<number>(0); // 0..0.08 OKLab distance
  readonly filterQuery = signal<string>('');
  readonly selectedColorId = signal<string | null>(null);
  readonly selectedColorIds = signal<ReadonlySet<string>>(new Set());
  readonly selectionAnchorId = signal<string | null>(null);

  readonly displayedColors = computed<readonly ColorInfo[]>(() => {
    const raw = this.analysis().colors;
    const merged = deduplicateColors(raw, this.mergeThreshold());
    const q = this.filterQuery().trim().toLowerCase();
    const filtered = q
      ? merged.filter(
          (c) =>
            c.hexAlpha.toLowerCase().includes(q) ||
            c.rgbString.toLowerCase().includes(q) ||
            c.oklchString.toLowerCase().includes(q) ||
            c.tailwind.name.toLowerCase().includes(q) ||
            c.variables.some((v) => v.toLowerCase().includes(q)) ||
            c.sources.some((s) => s.toLowerCase().includes(q)),
        )
      : merged;
    return sortColors(filtered, this.sortMode());
  });

  /** Selected colors in current display order (empty when no explicit multi-selection is active). */
  readonly selectedColors = computed<readonly ColorInfo[]>(() => {
    const ids = this.selectedColorIds();
    if (ids.size === 0) return [];
    return this.displayedColors().filter((c) => ids.has(c.id));
  });

  readonly selectedCount = computed(() => this.selectedColors().length);

  /** Target list for exports/actions: selected tiles if any are selected, otherwise all visible colors. */
  readonly effectiveColors = computed<readonly ColorInfo[]>(() => {
    const sel = this.selectedColors();
    return sel.length > 0 ? sel : this.displayedColors();
  });

  readonly selectedColor = computed<ColorInfo | null>(() => {
    const id = this.selectedColorId();
    const list = this.displayedColors();
    if (!id) return list[0] ?? null;
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });

  // Shared 5-color studio palette (synced across Wheel, Image, Gradient, Contrast, Explore)
  readonly workingPalette = signal<readonly string[]>([
    '#424242',
    '#ff98bb',
    '#ba1650',
    '#cccccc',
    '#056c5c',
  ]);
  readonly workingPaletteName = signal<string>('Studio Palette');

  // Shared Image preview for Image Extractor & Gradient from Image (populated from URL screenshot, PDF, SVG, or Image)
  readonly studioImageDataUrl = signal<string | null>(null);
  readonly studioImageName = signal<string>('Sample Artwork');
  readonly studioImageSource = signal<'sample' | 'url' | 'pdf' | 'svg' | 'image'>('sample');
  readonly studioImageUrl = signal<string | null>(null);
  readonly screenshotBusy = signal(false);
  readonly screenshotEngine = signal<string | null>(null);
  readonly screenshotError = signal<string | null>(null);

  // Contrast analyzer pair
  readonly contrastFg = signal<string>('#1f2328');
  readonly contrastBg = signal<string>('#ffffff');

  // Gradient stops
  readonly gradientStops = signal<readonly GradientStop[]>([
    { id: 's-0', hex: '#0969da', position: 0 },
    { id: 's-1', hex: '#ba1650', position: 52 },
    { id: 's-2', hex: '#056c5c', position: 100 },
  ]);

  // Saved user palettes
  readonly savedPalettes = signal<readonly CuratedPalette[]>(this.loadSavedPalettes());
  readonly allPalettes = computed<readonly CuratedPalette[]>(() => [
    ...this.savedPalettes(),
    ...CURATED_PALETTES,
  ]);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private analysisEpoch = 0;

  notify(message: string): void {
    this.toast.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 2800);
  }

  async copyValue(value: string, label?: string): Promise<void> {
    const ok = await this.platform.copyText(value);
    this.notify(ok ? `Copied ${label ? `${label}: ` : ''}${value}` : 'Clipboard copy failed');
  }

  /** Selects a color tile using classic desktop modifiers (Click, Cmd/Ctrl+Click, Shift+Click range). */
  selectColorTile(id: string, opts: { shiftKey?: boolean; toggleKey?: boolean } = {}): void {
    const list = this.displayedColors();
    const targetIdx = list.findIndex((c) => c.id === id);
    if (targetIdx < 0) return;

    this.selectedColorId.set(id);

    if (opts.shiftKey) {
      const anchorId = this.selectionAnchorId();
      const anchorIdx = anchorId ? list.findIndex((c) => c.id === anchorId) : 0;
      const from = Math.min(anchorIdx >= 0 ? anchorIdx : 0, targetIdx);
      const to = Math.max(anchorIdx >= 0 ? anchorIdx : 0, targetIdx);
      const next = opts.toggleKey ? new Set(this.selectedColorIds()) : new Set<string>();
      for (let i = from; i <= to; i++) {
        next.add(list[i].id);
      }
      this.selectedColorIds.set(next);
      if (!anchorId || anchorIdx < 0) {
        this.selectionAnchorId.set(list[from].id);
      }
      return;
    }

    if (opts.toggleKey) {
      const next = new Set(this.selectedColorIds());
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      this.selectedColorIds.set(next);
      this.selectionAnchorId.set(id);
      return;
    }

    // Plain click: select single tile (clicking the only selected tile again keeps it focused)
    this.selectedColorIds.set(new Set([id]));
    this.selectionAnchorId.set(id);
  }

  /** Checkbox toggle on a tile (preserves existing multi-selection; Shift adds a range). */
  toggleColorTile(id: string, shiftKey = false): void {
    if (shiftKey) {
      this.selectColorTile(id, { shiftKey: true, toggleKey: true });
      return;
    }
    this.selectColorTile(id, { toggleKey: true });
  }

  selectAllColors(): void {
    const list = this.displayedColors();
    this.selectedColorIds.set(new Set(list.map((c) => c.id)));
    if (list.length > 0 && !this.selectionAnchorId()) {
      this.selectionAnchorId.set(list[0].id);
    }
  }

  deselectAllColors(): void {
    this.selectedColorIds.set(new Set());
    this.selectionAnchorId.set(null);
  }

  invertColorSelection(): void {
    const current = this.selectedColorIds();
    const next = new Set<string>();
    for (const c of this.displayedColors()) {
      if (!current.has(c.id)) {
        next.add(c.id);
      }
    }
    this.selectedColorIds.set(next);
  }

  async copySelectedAsHtml(): Promise<void> {
    const targets = this.effectiveColors();
    if (targets.length === 0) return;
    const { html, plain } = buildGmailHtmlFragment(
      targets,
      this.analysis().cssVariables,
      this.analysis().title,
    );
    const ok = await this.platform.copyHtml(html, plain);
    const countLabel =
      this.selectedCount() > 0
        ? `${targets.length} selected ${targets.length === 1 ? 'tile' : 'tiles'}`
        : `all ${targets.length} tiles`;
    this.notify(
      ok
        ? `Copied ${countLabel} as HTML (ready to paste into Gmail)`
        : 'HTML clipboard copy failed',
    );
  }

  async analyzeUrl(url: string): Promise<void> {
    const trimmed = url.trim();
    if (!trimmed) return;
    const epoch = ++this.analysisEpoch;
    this.urlInput.set(trimmed);
    this.activeSection.set('analyze');
    this.busy.set(true);
    this.busyLabel.set(`Fetching ${trimmed}…`);
    this.error.set(null);
    this.screenshotError.set(null);

    // Kick off live website screenshot capture in parallel on desktop so it is ready immediately in Image & Gradient
    const shotPromise = this.platform.isDesktop ? this.runScreenshotCapture(trimmed, epoch) : null;

    try {
      const payload = await this.platform.fetchWebsite(trimmed);
      if (epoch !== this.analysisEpoch) return;
      const result = analyzeWebsitePayload(payload);
      this.analysis.set(result);
      this.urlInput.set(result.sourceLabel);
      this.deselectAllColors();
      this.selectedColorId.set(result.colors[0]?.id ?? null);
      this.studioImageUrl.set(result.sourceLabel);
      this.activeSection.set('analyze');
      this.syncTopPaletteFromAnalysis(result);
      this.notify(
        `Extracted ${result.colors.length} colors & ${result.cssVariables.length} CSS variables`,
      );
      // If the parallel screenshot already resolved before fetchWebsite finished, attach it now
      if (shotPromise) {
        void shotPromise.then((dataUrl) => {
          if (dataUrl && epoch === this.analysisEpoch) {
            this.attachScreenshotToCurrentAnalysis(dataUrl, result.title, result.sourceLabel);
          }
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.error.set(msg);
    } finally {
      if (epoch === this.analysisEpoch) {
        this.busy.set(false);
        this.busyLabel.set('');
      }
    }
  }

  /** Captures (or refreshes) a website screenshot directly into the Image & Gradient studio. */
  async captureUrlScreenshot(url: string): Promise<void> {
    const trimmed = url.trim();
    if (!trimmed) return;
    if (!this.platform.isDesktop) {
      this.screenshotError.set(
        'Live website screenshots require the Color Commander desktop app (Tauri).',
      );
      return;
    }
    const epoch = ++this.analysisEpoch;
    const dataUrl = await this.runScreenshotCapture(trimmed, epoch);
    if (dataUrl && epoch === this.analysisEpoch) {
      const label = trimmed.replace(/^https?:\/\//i, '').replace(/\/$/, '');
      this.studioImageDataUrl.set(dataUrl);
      this.studioImageName.set(label);
      this.studioImageSource.set('url');
      this.studioImageUrl.set(trimmed);
      if (this.analysis().sourceType === 'url' && this.analysis().sourceLabel === trimmed) {
        this.analysis.update((cur) => ({ ...cur, previewDataUrl: dataUrl }));
      }
      this.notify(`Screenshot captured (${this.screenshotEngine() ?? 'headless'})`);
    }
  }

  async analyzeFiles(files: readonly FileInputPayload[]): Promise<void> {
    if (files.length === 0) return;
    const shortcutUrl = extractUrlFromShortcutFile(files[0]);
    if (shortcutUrl) {
      await this.analyzeUrl(shortcutUrl);
      return;
    }
    const epoch = ++this.analysisEpoch;
    this.busy.set(true);
    this.busyLabel.set(`Analyzing ${files[0].name}…`);
    this.error.set(null);
    this.screenshotBusy.set(false);
    this.screenshotError.set(null);
    try {
      const result = await analyzeFile(files[0]);
      if (epoch !== this.analysisEpoch) return;
      this.analysis.set(result);
      this.deselectAllColors();
      this.selectedColorId.set(result.colors[0]?.id ?? null);
      // Forward visual previews (Images, rendered PDF Page 1, SVGs) directly to Image & Gradient studios
      if (result.previewDataUrl) {
        this.studioImageDataUrl.set(result.previewDataUrl);
        this.studioImageName.set(result.title);
        const srcKind =
          result.sourceType === 'pdf' ||
          result.sourceType === 'svg' ||
          result.sourceType === 'image'
            ? result.sourceType
            : 'image';
        this.studioImageSource.set(srcKind);
        this.studioImageUrl.set(null);
        this.screenshotEngine.set(null);
      }
      this.syncTopPaletteFromAnalysis(result);
      this.activeSection.set('analyze');
      this.notify(`Analyzed ${result.title} — ${result.colors.length} colors found`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.error.set(msg);
    } finally {
      if (epoch === this.analysisEpoch) {
        this.busy.set(false);
        this.busyLabel.set('');
      }
    }
  }

  async openFileDialog(): Promise<void> {
    try {
      const files = await this.platform.pickFiles();
      if (files.length > 0) {
        await this.analyzeFiles(files);
      }
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : String(err));
    }
  }

  analyzeCodeText(code: string, label = 'Custom Code'): void {
    this.error.set(null);
    const result = analyzePastedCode(code, label);
    this.analysis.set(result);
    this.deselectAllColors();
    this.selectedColorId.set(result.colors[0]?.id ?? null);
    this.syncTopPaletteFromAnalysis(result);
    this.notify(
      `Parsed ${result.colors.length} colors & ${result.cssVariables.length} CSS variables`,
    );
  }

  loadColorsIntoAnalyze(hexes: readonly string[], title: string): void {
    const colors: ColorInfo[] = [];
    for (const h of hexes) {
      const rgb = parseColor(h);
      if (rgb) colors.push(buildColorInfo(rgb, { count: 1, sources: [title] }));
    }
    const cssLines = colors.map((c, i) => `  --color-${i + 1}: ${c.hex}; /* ${c.oklchString} */`);
    this.analysis.set({
      title,
      sourceType: 'palette',
      sourceLabel: title,
      analyzedAt: Date.now(),
      colors,
      cssVariables: [],
      rawCode: `:root {\n${cssLines.join('\n')}\n}`,
      rawCodeLanguage: 'CSS',
      warnings: [],
      totalMatches: colors.length,
    });
    this.deselectAllColors();
    this.selectedColorId.set(colors[0]?.id ?? null);
    this.activeSection.set('analyze');
  }

  sendToWheel(hexes: readonly string[], name?: string): void {
    const five = this.normalizeToFive(hexes);
    this.workingPalette.set(five);
    if (name) this.workingPaletteName.set(name);
    this.activeSection.set('wheel');
    this.notify('Loaded palette into Color Wheel');
  }

  sendToGradient(hexes: readonly string[]): void {
    const clean = hexes.slice(0, 5);
    if (clean.length < 2) return;
    const stops: GradientStop[] = clean.map((hex, i) => ({
      id: `s-${i}`,
      hex,
      position: Math.round((i / (clean.length - 1)) * 100),
    }));
    this.gradientStops.set(stops);
    this.activeSection.set('gradient');
    this.notify('Loaded colors into Gradient Studio');
  }

  sendToContrast(fg: string, bg?: string): void {
    this.contrastFg.set(fg);
    if (bg) this.contrastBg.set(bg);
    this.activeSection.set('contrast');
  }

  saveCurrentPalette(name: string, colors: readonly string[]): void {
    const trimmed = name.trim() || 'Untitled Palette';
    const entry: CuratedPalette = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      category: 'Saved',
      tags: ['saved', 'custom'],
      colors: colors.slice(0, 8),
      custom: true,
    };
    const next = [entry, ...this.savedPalettes()];
    this.savedPalettes.set(next);
    this.persistSavedPalettes(next);
    this.notify(`Saved "${trimmed}" to Explore`);
  }

  deleteSavedPalette(id: string): void {
    const next = this.savedPalettes().filter((p) => p.id !== id);
    this.savedPalettes.set(next);
    this.persistSavedPalettes(next);
    this.notify('Removed saved palette');
  }

  async pickEyedropperColor(): Promise<void> {
    const hex = await this.platform.pickScreenColor();
    if (!hex) return;
    await this.copyValue(hex, 'Picked');
    const current = this.analysis();
    const rgb = parseColor(hex);
    if (rgb) {
      const info = buildColorInfo(rgb, { count: 1, sources: ['Eyedropper'] });
      const exists = current.colors.some((c) => c.hex === info.hex);
      if (!exists) {
        this.analysis.set({
          ...current,
          colors: [info, ...current.colors],
          totalMatches: current.totalMatches + 1,
        });
      }
      this.selectedColorId.set(info.id);
    }
  }

  private async runScreenshotCapture(url: string, epoch: number): Promise<string | null> {
    this.screenshotBusy.set(true);
    this.screenshotError.set(null);
    try {
      const shot = await this.platform.captureWebsiteScreenshot(url);
      if (epoch !== this.analysisEpoch) return null;
      if (shot) {
        this.screenshotEngine.set(shot.engine);
        return shot.dataUrl;
      }
      return null;
    } catch (err) {
      if (epoch === this.analysisEpoch) {
        this.screenshotError.set(err instanceof Error ? err.message : String(err));
      }
      return null;
    } finally {
      if (epoch === this.analysisEpoch) {
        this.screenshotBusy.set(false);
      }
    }
  }

  private attachScreenshotToCurrentAnalysis(
    dataUrl: string,
    title: string,
    sourceUrl: string,
  ): void {
    this.studioImageDataUrl.set(dataUrl);
    this.studioImageName.set(title || sourceUrl);
    this.studioImageSource.set('url');
    this.studioImageUrl.set(sourceUrl);
    this.analysis.update((cur) => ({ ...cur, previewDataUrl: dataUrl }));

    // If static HTML/CSS returned very few colors (e.g. Canvas/SPA site), enrich Analyze from screenshot pixels
    if (this.analysis().colors.length < 3 && typeof document !== 'undefined') {
      void loadImage(dataUrl)
        .then((img) => {
          const { data, width, height } = imageToPixelData(img, 200);
          const visual = extractPaletteFromPixels(
            data,
            width,
            height,
            10,
            'dominant',
            'Screenshot',
          );
          if (visual.colors.length > 0) {
            this.analysis.update((cur) => {
              const existingHexes = new Set(cur.colors.map((c) => c.hex));
              const extra = visual.colors.filter((c) => !existingHexes.has(c.hex));
              const merged = [...cur.colors, ...extra];
              return { ...cur, colors: merged, totalMatches: cur.totalMatches + extra.length };
            });
            this.syncTopPaletteFromAnalysis(this.analysis());
          }
        })
        .catch(() => undefined);
    }

    const engine = this.screenshotEngine();
    this.notify(
      engine
        ? `Screenshot captured (${engine}) — ready in Image & Gradient`
        : 'Website screenshot ready in Image & Gradient',
    );
  }

  private syncTopPaletteFromAnalysis(result: AnalysisResult): void {
    if (result.colors.length === 0) return;
    // Prefer distinct chromatic + key neutral colors for the 5-color studio palette
    const merged = deduplicateColors(result.colors, 0.045);
    const top = merged.slice(0, 5).map((c) => c.hex);
    if (top.length >= 2) {
      this.workingPalette.set(this.normalizeToFive(top));
      this.workingPaletteName.set(result.title);
      this.contrastFg.set(top[0]);
      this.contrastBg.set(top[top.length - 1] === top[0] ? '#ffffff' : top[top.length - 1]);
    }
  }

  private normalizeToFive(hexes: readonly string[]): string[] {
    const clean = hexes.filter((h) => parseColor(h) !== null);
    if (clean.length === 0) return ['#111111', '#0969da', '#ba1650', '#056c5c', '#f4f4f0'];
    const out: string[] = [];
    for (let i = 0; i < 5; i++) {
      out.push(clean[i % clean.length]);
    }
    return out;
  }

  private loadSavedPalettes(): CuratedPalette[] {
    try {
      const raw = localStorage.getItem(SAVED_PALETTES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private persistSavedPalettes(list: readonly CuratedPalette[]): void {
    try {
      localStorage.setItem(SAVED_PALETTES_KEY, JSON.stringify(list));
    } catch {
      // ignore storage quota errors
    }
  }
}
