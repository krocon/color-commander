import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CvdMode, HarmonyMode } from '../../core/color/color.models';
import {
  buildColorInfo,
  formatHex,
  generateHarmony,
  hsvToRgb,
  oklchToRgb,
  parseColor,
  rgbToHsv,
  rgbToOklch,
  simulateCvd,
} from '../../core/color/color-math';
import { I18nService } from '../../core/i18n/i18n.service';
import { PaletteStore } from '../../core/state/palette.store';

interface HarmonyOption {
  readonly id: HarmonyMode;
  readonly label: string;
}

const WHEEL_SIZE = 248;
const WHEEL_RADIUS = WHEEL_SIZE / 2 - 10;

@Component({
  selector: 'app-color-wheel',
  templateUrl: './color-wheel.html',
  styleUrl: './color-wheel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorWheelComponent implements AfterViewInit {
  protected readonly store = inject(PaletteStore);
  protected readonly i18n = inject(I18nService);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('wheelCanvas');

  protected readonly harmonies = computed<readonly HarmonyOption[]>(() => [
    { id: 'analogous', label: this.i18n.t('wheel.harmony.analogous') },
    { id: 'monochromatic', label: this.i18n.t('wheel.harmony.monochromatic') },
    { id: 'triad', label: this.i18n.t('wheel.harmony.triad') },
    { id: 'complementary', label: this.i18n.t('wheel.harmony.complementary') },
    { id: 'split-complementary', label: this.i18n.t('wheel.harmony.splitComplementary') },
    { id: 'double-split', label: this.i18n.t('wheel.harmony.doubleSplit') },
    { id: 'square', label: this.i18n.t('wheel.harmony.square') },
    { id: 'compound', label: this.i18n.t('wheel.harmony.compound') },
    { id: 'shades', label: this.i18n.t('wheel.harmony.shades') },
    { id: 'custom', label: this.i18n.t('wheel.harmony.custom') },
  ]);

  protected readonly cvdModes = computed<readonly { id: CvdMode; label: string }[]>(() => [
    { id: 'none', label: this.i18n.t('wheel.cvd.none') },
    { id: 'protanopia', label: this.i18n.t('wheel.cvd.protanopia') },
    { id: 'deuteranopia', label: this.i18n.t('wheel.cvd.deuteranopia') },
    { id: 'tritanopia', label: this.i18n.t('wheel.cvd.tritanopia') },
    { id: 'achromatopsia', label: this.i18n.t('wheel.cvd.achromatopsia') },
  ]);

  protected readonly harmonyMode = signal<HarmonyMode>('custom');
  protected readonly cvdMode = signal<CvdMode>('none');
  protected readonly activeIndex = signal<number>(2);
  protected readonly locked = signal<readonly boolean[]>([false, false, false, false, false]);

  private readonly history = signal<readonly (readonly string[])[]>([]);
  private readonly historyPos = signal<number>(-1);
  private draggingIndex = -1;
  private wheelBitmap: ImageData | null = null;

  protected readonly swatches = computed(() => {
    const mode = this.cvdMode();
    return this.store.workingPalette().map((hex, index) => {
      const rgb = parseColor(hex) ?? { r: 128, g: 128, b: 128, a: 1 };
      const info = buildColorInfo(rgb);
      const simRgb = simulateCvd(rgb, mode);
      const simInfo = mode === 'none' ? info : buildColorInfo(simRgb);
      return {
        index,
        info,
        simHex: simInfo.hex,
        simText: simInfo.bestTextColor,
        locked: this.locked()[index] ?? false,
      };
    });
  });

  protected readonly activeSwatch = computed(() => {
    const idx = this.activeIndex();
    return this.swatches()[idx] ?? this.swatches()[0];
  });

  protected readonly canUndo = computed(() => this.historyPos() > 0);
  protected readonly canRedo = computed(() => this.historyPos() < this.history().length - 1);

  constructor() {
    this.pushHistory(this.store.workingPalette());

    effect(() => {
      this.store.workingPalette();
      this.activeIndex();
      this.cvdMode();
      this.drawWheel();
    });
  }

  ngAfterViewInit(): void {
    this.drawWheel();
  }

  protected selectHarmony(mode: HarmonyMode): void {
    this.harmonyMode.set(mode);
    if (mode === 'custom') return;
    const baseHex = this.store.workingPalette()[2] ?? this.store.workingPalette()[0];
    const generated = generateHarmony(baseHex, mode);
    const locks = this.locked();
    const merged = generated.map((h, i) => (locks[i] ? this.store.workingPalette()[i] : h));
    this.commitPalette(merged);
  }

  protected generateRandom(): void {
    const h = Math.floor(Math.random() * 360);
    const s = 45 + Math.floor(Math.random() * 48);
    const v = 45 + Math.floor(Math.random() * 48);
    const baseHex = formatHex(hsvToRgb(h, s, v, 1));
    const modes: HarmonyMode[] = [
      'analogous',
      'triad',
      'complementary',
      'split-complementary',
      'compound',
      'square',
      'monochromatic',
    ];
    const mode =
      this.harmonyMode() === 'custom'
        ? modes[Math.floor(Math.random() * modes.length)]
        : this.harmonyMode();
    const generated = generateHarmony(baseHex, mode);
    const locks = this.locked();
    const merged = generated.map((col, i) => (locks[i] ? this.store.workingPalette()[i] : col));
    this.commitPalette(merged);
  }

  protected undo(): void {
    const pos = this.historyPos();
    if (pos <= 0) return;
    this.historyPos.set(pos - 1);
    this.store.workingPalette.set(this.history()[pos - 1]);
  }

  protected redo(): void {
    const pos = this.historyPos();
    if (pos >= this.history().length - 1) return;
    this.historyPos.set(pos + 1);
    this.store.workingPalette.set(this.history()[pos + 1]);
  }

  protected toggleLock(index: number): void {
    const next = [...this.locked()];
    next[index] = !next[index];
    this.locked.set(next);
  }

  protected setAsBase(index: number): void {
    const list = [...this.store.workingPalette()];
    const chosen = list[index];
    if (!chosen) return;
    if (this.harmonyMode() === 'custom') {
      [list[2], list[index]] = [list[index], list[2]];
      this.activeIndex.set(2);
      this.commitPalette(list);
    } else {
      const next = generateHarmony(chosen, this.harmonyMode());
      this.activeIndex.set(2);
      this.commitPalette(next);
    }
  }

  protected onHexInput(index: number, raw: string): void {
    const parsed = parseColor(raw);
    if (!parsed) return;
    this.updateSwatchHex(index, formatHex(parsed), true);
  }

  protected onOklchChange(channel: 'l' | 'c' | 'h', rawValue: string): void {
    const idx = this.activeIndex();
    const current = this.activeSwatch();
    if (!current) return;
    const oklch = { ...current.info.oklch };
    const v = Number(rawValue);
    if (channel === 'l') oklch.l = v / 100;
    if (channel === 'c') oklch.c = v / 1000;
    if (channel === 'h') oklch.h = v;
    const rgb = oklchToRgb(oklch.l, oklch.c, oklch.h, 1);
    this.updateSwatchHex(idx, formatHex(rgb), false);
  }

  protected onOklchCommit(): void {
    this.pushHistory(this.store.workingPalette());
  }

  protected onWheelPointerDown(event: PointerEvent): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    const { x, y } = this.pointerToWheel(event, canvas);
    const cx = WHEEL_SIZE / 2;
    const cy = WHEEL_SIZE / 2;

    // Hit-test existing handles
    let hit = -1;
    let bestDist = 18;
    this.store.workingPalette().forEach((hex, idx) => {
      const pos = this.hexToWheelPos(hex, cx, cy);
      const d = Math.hypot(pos.x - x, pos.y - y);
      if (d < bestDist) {
        bestDist = d;
        hit = idx;
      }
    });

    this.draggingIndex = hit >= 0 ? hit : this.activeIndex();
    this.activeIndex.set(this.draggingIndex);
    canvas.setPointerCapture(event.pointerId);
    this.applyWheelPoint(x, y, cx, cy);
  }

  protected onWheelPointerMove(event: PointerEvent): void {
    if (this.draggingIndex < 0) return;
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    const { x, y } = this.pointerToWheel(event, canvas);
    this.applyWheelPoint(x, y, WHEEL_SIZE / 2, WHEEL_SIZE / 2);
  }

  protected onWheelPointerUp(event: PointerEvent): void {
    if (this.draggingIndex < 0) return;
    this.draggingIndex = -1;
    const canvas = this.canvasRef()?.nativeElement;
    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    this.pushHistory(this.store.workingPalette());
  }

  protected onCvdChange(event: Event): void {
    this.cvdMode.set((event.target as HTMLSelectElement).value as CvdMode);
  }

  protected onSavePalette(): void {
    this.store.saveCurrentPalette(this.store.workingPaletteName(), this.store.workingPalette());
  }

  protected onOpenInAnalyze(): void {
    this.store.loadColorsIntoAnalyze(this.store.workingPalette(), this.store.workingPaletteName());
  }

  protected onSendToGradient(): void {
    this.store.sendToGradient(this.store.workingPalette());
  }

  protected onSendToContrast(): void {
    const p = this.store.workingPalette();
    this.store.sendToContrast(p[0], p[p.length - 1]);
  }

  private applyWheelPoint(x: number, y: number, cx: number, cy: number): void {
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.min(WHEEL_RADIUS, Math.hypot(dx, dy));
    const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const sat = (dist / WHEEL_RADIUS) * 100;
    const existing = parseColor(this.store.workingPalette()[this.draggingIndex]) ?? {
      r: 120,
      g: 120,
      b: 120,
      a: 1,
    };
    const prevV = Math.max(25, rgbToHsv(existing).v);
    const nextHex = formatHex(hsvToRgb(angle, sat, prevV, 1));
    this.updateSwatchHex(this.draggingIndex, nextHex, false);
  }

  private updateSwatchHex(index: number, hex: string, recordHistory: boolean): void {
    if (index === 2 && this.harmonyMode() !== 'custom') {
      const generated = generateHarmony(hex, this.harmonyMode());
      const locks = this.locked();
      const merged = generated.map((c, i) =>
        i !== 2 && locks[i] ? this.store.workingPalette()[i] : c,
      );
      this.store.workingPalette.set(merged);
    } else {
      const next = [...this.store.workingPalette()];
      next[index] = hex;
      this.store.workingPalette.set(next);
    }
    if (recordHistory) {
      this.pushHistory(this.store.workingPalette());
    }
  }

  private commitPalette(next: readonly string[]): void {
    this.store.workingPalette.set(next);
    this.pushHistory(next);
  }

  private pushHistory(palette: readonly string[]): void {
    const pos = this.historyPos();
    const sliced = this.history().slice(0, pos + 1);
    sliced.push([...palette]);
    if (sliced.length > 40) sliced.shift();
    this.history.set(sliced);
    this.historyPos.set(sliced.length - 1);
  }

  private pointerToWheel(event: PointerEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WHEEL_SIZE,
      y: ((event.clientY - rect.top) / rect.height) * WHEEL_SIZE,
    };
  }

  private hexToWheelPos(hex: string, cx: number, cy: number): { x: number; y: number } {
    const rgb = parseColor(hex) ?? { r: 128, g: 128, b: 128, a: 1 };
    const hsv = rgbToHsv(rgb);
    const rad = (hsv.h * Math.PI) / 180;
    const r = (hsv.s / 100) * WHEEL_RADIUS;
    return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
  }

  private drawWheel(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const pxSize = Math.round(WHEEL_SIZE * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
      this.wheelBitmap = null;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = WHEEL_SIZE / 2;
    const cy = WHEEL_SIZE / 2;

    if (!this.wheelBitmap) {
      const img = ctx.createImageData(pxSize, pxSize);
      const data = img.data;
      const rPx = WHEEL_RADIUS * dpr;
      const cPx = cx * dpr;
      for (let py = 0; py < pxSize; py++) {
        for (let px = 0; px < pxSize; px++) {
          const dx = px - cPx;
          const dy = py - cPx;
          const dist = Math.hypot(dx, dy);
          if (dist > rPx) continue;
          const h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          const s = (dist / rPx) * 100;
          const rgb = hsvToRgb(h, s, 94, 1);
          const idx = (py * pxSize + px) * 4;
          const edgeAlpha = dist > rPx - 1.5 ? Math.max(0, (rPx - dist) / 1.5) : 1;
          data[idx] = rgb.r;
          data[idx + 1] = rgb.g;
          data[idx + 2] = rgb.b;
          data[idx + 3] = Math.round(edgeAlpha * 255);
        }
      }
      this.wheelBitmap = img;
    }

    ctx.clearRect(0, 0, pxSize, pxSize);
    ctx.putImageData(this.wheelBitmap, 0, 0);

    ctx.save();
    ctx.scale(dpr, dpr);

    // Subtle wheel rim
    ctx.beginPath();
    ctx.arc(cx, cy, WHEEL_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(128,128,128,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const palette = this.store.workingPalette();
    const active = this.activeIndex();

    // Spokes from center to each color handle
    palette.forEach((hex, idx) => {
      const pos = this.hexToWheelPos(hex, cx, cy);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pos.x, pos.y);
      ctx.strokeStyle = idx === active ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.48)';
      ctx.lineWidth = idx === active ? 2 : 1.2;
      ctx.stroke();
    });

    // Handles
    palette.forEach((hex, idx) => {
      const pos = this.hexToWheelPos(hex, cx, cy);
      const isBase = idx === 2;
      const isActive = idx === active;
      const radius = isBase ? 11 : isActive ? 10 : 8;

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius + 2, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#000000' : 'rgba(0,0,0,0.45)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = hex;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isActive ? 2.5 : 1.75;
      ctx.stroke();
    });

    ctx.restore();
  }

  protected formatOklchL(hex: string): number {
    const rgb = parseColor(hex) ?? { r: 128, g: 128, b: 128, a: 1 };
    return Math.round(rgbToOklch(rgb).l * 100);
  }

  protected formatOklchC(hex: string): number {
    const rgb = parseColor(hex) ?? { r: 128, g: 128, b: 128, a: 1 };
    return Math.round(rgbToOklch(rgb).c * 1000);
  }

  protected formatOklchH(hex: string): number {
    const rgb = parseColor(hex) ?? { r: 128, g: 128, b: 128, a: 1 };
    return Math.round(rgbToOklch(rgb).h);
  }
}
