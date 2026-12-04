import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { FileInputPayload } from './core/extract/document-extractor';
import { PlatformService } from './core/platform/platform.service';
import { AppSection, PaletteStore } from './core/state/palette.store';
import { ThemeService } from './core/theme/theme.service';
import { AnalyzeViewComponent } from './features/analyze/analyze-view';
import { ContrastAnalyzerComponent } from './features/contrast/contrast-analyzer';
import { ExploreViewComponent } from './features/explore/explore-view';
import { GradientStudioComponent } from './features/gradient/gradient-studio';
import { ImageExtractComponent } from './features/image-extract/image-extract';
import { ColorWheelComponent } from './features/wheel/color-wheel';

interface NavTab {
  readonly id: AppSection;
  readonly label: string;
}

@Component({
  selector: 'app-root',
  imports: [
    AnalyzeViewComponent,
    ColorWheelComponent,
    ImageExtractComponent,
    GradientStudioComponent,
    ContrastAnalyzerComponent,
    ExploreViewComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(PaletteStore);
  protected readonly theme = inject(ThemeService);
  protected readonly platform = inject(PlatformService);

  protected readonly draggingOver = signal(false);
  private dragDepth = 0;

  protected readonly navTabs: readonly NavTab[] = [
    { id: 'analyze', label: 'Analyze' },
    { id: 'wheel', label: 'Color Wheel' },
    { id: 'image', label: 'Image' },
    { id: 'gradient', label: 'Gradient' },
    { id: 'contrast', label: 'Contrast' },
    { id: 'explore', label: 'Explore' },
  ];

  protected setSection(id: AppSection): void {
    this.store.activeSection.set(id);
  }

  protected toggleTheme(): void {
    this.theme.toggle();
  }

  protected onEyedropper(): void {
    void this.store.pickEyedropperColor();
  }

  @HostListener('window:dragenter', ['$event'])
  protected onDragEnter(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragDepth++;
    this.draggingOver.set(true);
  }

  @HostListener('window:dragover', ['$event'])
  protected onDragOver(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
  }

  @HostListener('window:dragleave', ['$event'])
  protected onDragLeave(event: DragEvent): void {
    if (!this.draggingOver()) return;
    event.preventDefault();
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (this.dragDepth === 0) {
      this.draggingOver.set(false);
    }
  }

  @HostListener('window:drop', ['$event'])
  protected async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.dragDepth = 0;
    this.draggingOver.set(false);

    const fileList = event.dataTransfer?.files;
    if (!fileList || fileList.length === 0) return;
    const payloads: FileInputPayload[] = await Promise.all(
      Array.from(fileList).map(async (f) => ({
        name: f.name,
        mime: f.type || 'application/octet-stream',
        bytes: new Uint8Array(await f.arrayBuffer()),
      })),
    );
    await this.store.analyzeFiles(payloads);
  }
}
