import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ImageMood, SampledPin } from '../../core/color/color.models';
import {
  buildColorInfo,
  deduplicateColors,
  formatHex,
  parseColor,
} from '../../core/color/color-math';
import { bytesToBase64, loadImage } from '../../core/extract/document-extractor';
import {
  extractPaletteFromPixels,
  imageToPixelData,
  locateColorPinsOnImage,
  samplePixelAt,
} from '../../core/extract/image-extractor';
import { I18nService } from '../../core/i18n/i18n.service';
import { PlatformService } from '../../core/platform/platform.service';
import { PaletteStore } from '../../core/state/palette.store';

@Component({
  selector: 'app-image-extract',
  templateUrl: './image-extract.html',
  styleUrl: './image-extract.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageExtractComponent implements AfterViewInit {
  protected readonly store = inject(PaletteStore);
  protected readonly platform = inject(PlatformService);
  protected readonly i18n = inject(I18nService);
  private readonly stageRef = viewChild<ElementRef<HTMLDivElement>>('imageStage');

  protected readonly moods = computed<readonly { id: ImageMood; label: string }[]>(() => [
    { id: 'analyzed', label: this.i18n.t('image.mood.analyzed') },
    { id: 'colorful', label: this.i18n.t('image.mood.colorful') },
    { id: 'bright', label: this.i18n.t('image.mood.bright') },
    { id: 'muted', label: this.i18n.t('image.mood.muted') },
    { id: 'deep', label: this.i18n.t('image.mood.deep') },
    { id: 'dark', label: this.i18n.t('image.mood.dark') },
    { id: 'dominant', label: this.i18n.t('image.mood.dominant') },
  ]);

  protected readonly mood = signal<ImageMood>('colorful');
  protected readonly pins = signal<readonly SampledPin[]>([]);
  protected readonly imageSrc = signal<string>('');
  private readonly customImageName = signal<string>('');
  protected readonly imageName = computed<string>(() => {
    if (this.store.studioImageSource() === 'sample') {
      return this.i18n.t('image.bauhausName');
    }
    return this.customImageName() || this.store.studioImageName();
  });

  private pixelData: Uint8ClampedArray | null = null;
  private pixelW = 0;
  private pixelH = 0;
  private draggingPinId: string | null = null;

  protected readonly sourceBadge = computed(() => {
    switch (this.store.studioImageSource()) {
      case 'url':
        return this.store.screenshotEngine()
          ? `URL · ${this.store.screenshotEngine()}`
          : this.i18n.t('image.badgeUrlScreenshot');
      case 'pdf':
        return this.i18n.t('image.badgePdfPage');
      case 'svg':
        return this.i18n.t('image.badgeSvg');
      case 'image':
        return this.i18n.t('image.badgeImage');
      default:
        return this.i18n.t('image.badgeSample');
    }
  });

  protected readonly analyzedTopHexes = computed(() => {
    const merged = deduplicateColors(this.store.displayedColors(), 0.045);
    return merged.slice(0, 5).map((c) => c.hex);
  });

  protected readonly swatchInfos = computed(() =>
    this.pins().map((pin, idx) => {
      const rgb = parseColor(pin.hex) ?? { r: 128, g: 128, b: 128, a: 1 };
      return { index: idx, pin, info: buildColorInfo(rgb) };
    }),
  );

  constructor() {
    effect(() => {
      const external = this.store.studioImageDataUrl();
      const externalName = this.store.studioImageName();
      const source = this.store.studioImageSource();
      if (external && external !== untracked(() => this.imageSrc())) {
        this.customImageName.set(externalName);
        // When arriving from an analyzed URL/PDF/SVG, default to matching the Page 1 analyzed colors on the visual preview
        if (
          (source === 'url' || source === 'pdf' || source === 'svg') &&
          untracked(() => this.analyzedTopHexes().length > 0)
        ) {
          this.mood.set('analyzed');
        }
        void this.loadFromDataUrl(external);
      }
    });
  }

  ngAfterViewInit(): void {
    const existing = this.store.studioImageDataUrl();
    if (existing) {
      this.customImageName.set(this.store.studioImageName());
      const src = this.store.studioImageSource();
      if ((src === 'url' || src === 'pdf' || src === 'svg') && this.analyzedTopHexes().length > 0) {
        this.mood.set('analyzed');
      }
      void this.loadFromDataUrl(existing);
    } else if (!this.store.screenshotBusy()) {
      const sample = this.createBuiltInArtwork();
      this.store.studioImageDataUrl.set(sample);
      this.store.studioImageName.set(this.i18n.t('image.bauhausName'));
      this.store.studioImageSource.set('sample');
      void this.loadFromDataUrl(sample);
    }
  }

  protected async onPickImage(): Promise<void> {
    const files = await this.platform.pickFiles('.png,.jpg,.jpeg,.webp,.gif,.avif,.bmp,.svg');
    if (files.length === 0) return;
    const f = files[0];
    const mime = f.mime.startsWith('image/') ? f.mime : 'image/png';
    const dataUrl = `data:${mime};base64,${bytesToBase64(f.bytes)}`;
    this.store.studioImageDataUrl.set(dataUrl);
    this.store.studioImageName.set(f.name);
    this.store.studioImageSource.set('image');
    this.store.studioImageUrl.set(null);
    this.customImageName.set(f.name);
    if (this.mood() === 'analyzed') {
      this.mood.set('colorful');
    }
    await this.loadFromDataUrl(dataUrl);
  }

  protected onRefreshScreenshot(): void {
    const url = this.store.studioImageUrl();
    if (!url) return;
    void this.store.captureUrlScreenshot(url);
  }

  protected setMood(mood: ImageMood): void {
    this.mood.set(mood);
    this.recomputeMoodPins();
  }

  protected onPinDown(pinId: string, event: PointerEvent): void {
    event.preventDefault();
    this.draggingPinId = pinId;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected onPinMove(event: PointerEvent): void {
    if (!this.draggingPinId || !this.pixelData) return;
    const stage = this.stageRef()?.nativeElement;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const nx = Math.min(0.98, Math.max(0.02, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(0.98, Math.max(0.02, (event.clientY - rect.top) / rect.height));
    const sampled = samplePixelAt(this.pixelData, this.pixelW, this.pixelH, nx, ny, 2);
    const hex = formatHex(sampled);
    const targetId = this.draggingPinId;
    this.pins.update((list) =>
      list.map((p) => (p.id === targetId ? { ...p, x: nx, y: ny, hex } : p)),
    );
  }

  protected onPinUp(event: PointerEvent): void {
    if (!this.draggingPinId) return;
    this.draggingPinId = null;
    const el = event.currentTarget as HTMLElement;
    if (el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }
  }

  protected sendToWheel(): void {
    this.store.sendToWheel(
      this.pins().map((p) => p.hex),
      this.imageName(),
    );
  }

  protected sendToGradient(): void {
    this.store.sendToGradient(this.pins().map((p) => p.hex));
  }

  protected openInAnalyze(): void {
    this.store.loadColorsIntoAnalyze(
      this.pins().map((p) => p.hex),
      this.imageName(),
    );
  }

  protected savePalette(): void {
    this.store.saveCurrentPalette(
      this.imageName(),
      this.pins().map((p) => p.hex),
    );
  }

  private async loadFromDataUrl(dataUrl: string): Promise<void> {
    this.imageSrc.set(dataUrl);
    try {
      const img = await loadImage(dataUrl);
      const { data, width, height } = imageToPixelData(img, 240);
      this.pixelData = data;
      this.pixelW = width;
      this.pixelH = height;
      this.recomputeMoodPins();
    } catch {
      this.store.notify(this.i18n.t('image.decodeFailed'));
    }
  }

  private recomputeMoodPins(): void {
    if (!this.pixelData || this.pixelW === 0) return;

    if (this.mood() === 'analyzed') {
      const targets = this.analyzedTopHexes();
      if (targets.length > 0) {
        const matched = locateColorPinsOnImage(this.pixelData, this.pixelW, this.pixelH, targets);
        if (matched.length > 0) {
          this.pins.set(matched);
          return;
        }
      }
    }

    const res = extractPaletteFromPixels(
      this.pixelData,
      this.pixelW,
      this.pixelH,
      5,
      this.mood() === 'analyzed' ? 'dominant' : this.mood(),
      this.imageName(),
    );
    this.pins.set(res.pins);
  }

  /** Renders a crisp abstract architectural artwork as initial fallback before any URL/file is analyzed. */
  private createBuiltInArtwork(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 580;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const bg = ctx.createLinearGradient(0, 0, 960, 580);
    bg.addColorStop(0, '#102542');
    bg.addColorStop(0.5, '#056c5c');
    bg.addColorStop(1, '#1d1e2c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 580);

    const sun = ctx.createRadialGradient(690, 190, 10, 690, 190, 190);
    sun.addColorStop(0, '#ffd166');
    sun.addColorStop(0.65, '#f26419');
    sun.addColorStop(1, 'rgba(242,100,25,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(690, 190, 190, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ba1650';
    ctx.beginPath();
    ctx.moveTo(80, 580);
    ctx.lineTo(390, 120);
    ctx.lineTo(540, 120);
    ctx.lineTo(290, 580);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff98bb';
    ctx.fillRect(520, 320, 320, 170);

    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(90, 80, 210, 130);

    return canvas.toDataURL('image/png');
  }
}
