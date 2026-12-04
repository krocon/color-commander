import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ColorInfo, ColorSortMode, ExportFormat } from '../../core/color/color.models';
import {
  buildAseBinary,
  exportPaletteCode,
  renderSwatchSheetCanvas,
} from '../../core/color/color-export';
import { SAMPLE_DESIGN_SYSTEM_CSS } from '../../core/data/curated-palettes';
import { PlatformService } from '../../core/platform/platform.service';
import { PaletteStore } from '../../core/state/palette.store';
import { ThemeService } from '../../core/theme/theme.service';
import { CodeEditorComponent } from '../../shared/code-editor/code-editor';
import { ColorTableComponent } from '../../shared/color-table/color-table';
import { CssVarsTableComponent } from '../../shared/css-vars-table/css-vars-table';

export type AnalyzeViewMode = 'cards' | 'stripes' | 'table' | 'vars' | 'code';

@Component({
  selector: 'app-analyze-view',
  imports: [CodeEditorComponent, ColorTableComponent, CssVarsTableComponent],
  templateUrl: './analyze-view.html',
  styleUrl: './analyze-view.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalyzeViewComponent {
  protected readonly store = inject(PaletteStore);
  protected readonly platform = inject(PlatformService);
  protected readonly theme = inject(ThemeService);

  protected readonly urlInput = signal('');
  protected readonly viewMode = signal<AnalyzeViewMode>('cards');
  protected readonly exportFormat = signal<ExportFormat>('css');
  protected readonly showPasteDrawer = signal(false);
  protected readonly pasteDraft = signal(SAMPLE_DESIGN_SYSTEM_CSS);
  protected readonly varFilter = signal('');

  protected readonly exportBundle = computed(() =>
    exportPaletteCode(
      this.store.displayedColors(),
      this.store.analysis().cssVariables,
      this.exportFormat(),
      this.store.analysis().title,
    ),
  );

  protected readonly filteredVariables = computed(() => {
    const q = this.varFilter().trim().toLowerCase();
    const list = this.store.analysis().cssVariables;
    if (!q) return list;
    return list.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.resolvedHex.toLowerCase().includes(q) ||
        v.selector.toLowerCase().includes(q) ||
        v.rawValue.toLowerCase().includes(q),
    );
  });

  protected readonly stripeColors = computed(() => this.store.displayedColors().slice(0, 16));

  protected onUrlSubmit(event: Event): void {
    event.preventDefault();
    const url = this.urlInput().trim();
    if (!url) return;
    void this.store.analyzeUrl(url);
  }

  protected onOpenFiles(): void {
    void this.store.openFileDialog();
  }

  protected onAnalyzePaste(): void {
    const text = this.pasteDraft().trim();
    if (!text) return;
    this.store.analyzeCodeText(text, 'Pasted Stylesheet / Code');
    this.showPasteDrawer.set(false);
  }

  protected onLoadSample(): void {
    this.store.analyzeCodeText(SAMPLE_DESIGN_SYSTEM_CSS, 'Sample Design System');
  }

  protected onSortChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as ColorSortMode;
    this.store.sortMode.set(val);
  }

  protected onMergeChange(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.store.mergeThreshold.set(val / 1000);
  }

  protected onFilterInput(event: Event): void {
    this.store.filterQuery.set((event.target as HTMLInputElement).value);
  }

  protected onVarFilterInput(event: Event): void {
    this.varFilter.set((event.target as HTMLInputElement).value);
  }

  protected onSwatchClick(color: ColorInfo, event: MouseEvent): void {
    this.store.selectedColorId.set(color.id);
    if (event.shiftKey) {
      void this.store.copyValue(color.rgbString, 'RGB');
    } else if (event.altKey) {
      void this.store.copyValue(color.oklchString, 'OKLCH');
    } else {
      void this.store.copyValue(color.hexAlpha, 'HEX');
    }
  }

  protected onSelectColor(color: ColorInfo): void {
    this.store.selectedColorId.set(color.id);
  }

  protected onCopyText(value: string, label: string): void {
    void this.store.copyValue(value, label);
  }

  protected onTableCopy(ev: { value: string; label: string }): void {
    void this.store.copyValue(ev.value, ev.label);
  }

  protected onCopyExportCode(): void {
    void this.store.copyValue(this.exportBundle().code, this.exportFormat().toUpperCase());
  }

  protected async onSaveExportCode(): Promise<void> {
    const b = this.exportBundle();
    const slug = this.safeSlug(this.store.analysis().title);
    const ok = await this.platform.saveFile(
      `${slug}.${b.extension}`,
      b.code,
      b.mime,
      `${this.exportFormat().toUpperCase()} File`,
      [b.extension.split('.').pop() ?? 'txt'],
    );
    if (ok) this.store.notify(`Saved ${slug}.${b.extension}`);
  }

  protected async onDownloadAse(): Promise<void> {
    const colors = this.store.displayedColors();
    if (colors.length === 0) return;
    const ase = buildAseBinary(colors, this.store.analysis().title);
    const slug = this.safeSlug(this.store.analysis().title);
    const ok = await this.platform.saveFile(
      `${slug}.ase`,
      ase,
      'application/octet-stream',
      'Adobe Swatch Exchange',
      ['ase'],
    );
    if (ok) this.store.notify(`Exported ${slug}.ase`);
  }

  protected async onCopyPngSheet(): Promise<void> {
    const colors = this.store.displayedColors();
    if (colors.length === 0) return;
    const canvas = renderSwatchSheetCanvas(
      colors.slice(0, 48),
      this.store.analysis().title,
      this.theme.isDark(),
    );
    const ok = await this.platform.copyCanvasPng(canvas);
    this.store.notify(ok ? 'Copied swatch sheet PNG to clipboard' : 'Could not copy PNG image');
  }

  protected async onDownloadPngSheet(): Promise<void> {
    const colors = this.store.displayedColors();
    if (colors.length === 0) return;
    const canvas = renderSwatchSheetCanvas(
      colors.slice(0, 48),
      this.store.analysis().title,
      this.theme.isDark(),
    );
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) return;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const slug = this.safeSlug(this.store.analysis().title);
    const ok = await this.platform.saveFile(
      `${slug}-palette.png`,
      bytes,
      'image/png',
      'PNG Image',
      ['png'],
    );
    if (ok) this.store.notify(`Saved ${slug}-palette.png`);
  }

  protected onSendToWheel(): void {
    const hexes = this.store
      .displayedColors()
      .slice(0, 5)
      .map((c) => c.hex);
    this.store.sendToWheel(hexes, this.store.analysis().title);
  }

  protected onSendToGradient(): void {
    const hexes = this.store
      .displayedColors()
      .slice(0, 4)
      .map((c) => c.hex);
    this.store.sendToGradient(hexes);
  }

  protected onSendToContrast(color?: ColorInfo): void {
    const list = this.store.displayedColors();
    const fg = color?.hex ?? list[0]?.hex ?? '#000000';
    const bg = list.find((c) => c.hex !== fg)?.hex ?? '#ffffff';
    this.store.sendToContrast(fg, bg);
  }

  protected onSavePalette(): void {
    const hexes = this.store
      .displayedColors()
      .slice(0, 8)
      .map((c) => c.hex);
    if (hexes.length === 0) return;
    this.store.saveCurrentPalette(this.store.analysis().title, hexes);
  }

  private safeSlug(title: string): string {
    return (
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'palette'
    );
  }
}
