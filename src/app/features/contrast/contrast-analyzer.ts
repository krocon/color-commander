import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  buildColorInfo,
  evaluateContrast,
  formatHex,
  oklchToRgb,
  parseColor,
  rgbToOklch,
  suggestAccessibleColor,
} from '../../core/color/color-math';
import { I18nService } from '../../core/i18n/i18n.service';
import { PaletteStore } from '../../core/state/palette.store';

@Component({
  selector: 'app-contrast-analyzer',
  templateUrl: './contrast-analyzer.html',
  styleUrl: './contrast-analyzer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContrastAnalyzerComponent {
  protected readonly store = inject(PaletteStore);
  protected readonly i18n = inject(I18nService);

  protected readonly fgRgb = computed(
    () => parseColor(this.store.contrastFg()) ?? { r: 0, g: 0, b: 0, a: 1 },
  );
  protected readonly bgRgb = computed(
    () => parseColor(this.store.contrastBg()) ?? { r: 255, g: 255, b: 255, a: 1 },
  );

  protected readonly fgInfo = computed(() => buildColorInfo(this.fgRgb()));
  protected readonly bgInfo = computed(() => buildColorInfo(this.bgRgb()));
  protected readonly evaluation = computed(() => evaluateContrast(this.fgRgb(), this.bgRgb()));

  protected readonly fgFixAa = computed(() =>
    suggestAccessibleColor(this.fgRgb(), this.bgRgb(), 4.5),
  );
  protected readonly fgFixAaa = computed(() =>
    suggestAccessibleColor(this.fgRgb(), this.bgRgb(), 7),
  );
  protected readonly bgFixAa = computed(() =>
    suggestAccessibleColor(this.bgRgb(), this.fgRgb(), 4.5),
  );

  /** Up to 10 distinct colors from current analysis or working palette for the Contrast Matrix. */
  protected readonly matrixColors = computed(() => {
    const analyzed = this.store
      .displayedColors()
      .slice(0, 10)
      .map((c) => c.hex);
    if (analyzed.length >= 2) return analyzed;
    return [...this.store.workingPalette()];
  });

  protected readonly matrixRows = computed(() => {
    const hexes = this.matrixColors();
    const rgbs = hexes.map((h) => parseColor(h) ?? { r: 0, g: 0, b: 0, a: 1 });
    return hexes.map((bgHex, rIdx) => ({
      bgHex,
      cells: hexes.map((fgHex, cIdx) => {
        const evalRes = evaluateContrast(rgbs[cIdx], rgbs[rIdx]);
        return {
          fgHex,
          bgHex,
          same: rIdx === cIdx,
          ratio: evalRes.ratio,
          grade: evalRes.grade,
        };
      }),
    }));
  });

  protected onFgChange(raw: string): void {
    const parsed = parseColor(raw);
    if (parsed) this.store.contrastFg.set(formatHex(parsed));
  }

  protected onBgChange(raw: string): void {
    const parsed = parseColor(raw);
    if (parsed) this.store.contrastBg.set(formatHex(parsed));
  }

  protected onLightnessAdjust(target: 'fg' | 'bg', rawL: string): void {
    const rgb = target === 'fg' ? this.fgRgb() : this.bgRgb();
    const oklch = rgbToOklch(rgb);
    const next = formatHex(oklchToRgb(Number(rawL) / 100, oklch.c, oklch.h, 1));
    if (target === 'fg') this.store.contrastFg.set(next);
    else this.store.contrastBg.set(next);
  }

  protected swap(): void {
    const fg = this.store.contrastFg();
    const bg = this.store.contrastBg();
    this.store.contrastFg.set(bg);
    this.store.contrastBg.set(fg);
  }

  protected pickQuickSwatch(hex: string, event: MouseEvent): void {
    if (event.shiftKey) {
      this.store.contrastBg.set(hex);
    } else {
      this.store.contrastFg.set(hex);
    }
  }

  protected selectPair(fgHex: string, bgHex: string): void {
    this.store.contrastFg.set(fgHex);
    this.store.contrastBg.set(bgHex);
  }

  protected lightnessPercent(hex: string): number {
    const rgb = parseColor(hex) ?? { r: 0, g: 0, b: 0, a: 1 };
    return Math.round(rgbToOklch(rgb).l * 100);
  }

  protected formatGrade(grade: string): string {
    return grade === 'Fail' ? this.i18n.t('contrast.gradeFail') : grade;
  }
}
