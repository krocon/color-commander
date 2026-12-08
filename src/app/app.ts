import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { FileInputPayload } from './core/extract/document-extractor';
import {
  applyCompatibleDropEffect,
  classifyExternalDrag,
  DropDragKind,
  extractUrlFromDataTransfer,
  extractUrlFromShortcutFile,
  isUrlShortcutFileName,
} from './core/extract/drop-url';
import { I18nService } from './core/i18n/i18n.service';
import { isLanguageSetting } from './core/i18n/i18n.types';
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
  protected readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly dragKind = signal<DropDragKind | null>(null);
  protected readonly draggingOver = computed(() => this.dragKind() !== null);
  protected readonly dropOverlayTitle = computed(() => {
    const kind = this.dragKind();
    if (kind === 'url' || kind === 'text') return this.i18n.t('app.dropUrlTitle');
    if (kind === 'mixed') return this.i18n.t('app.dropMixedTitle');
    return this.i18n.t('app.dropFileTitle');
  });
  protected readonly dropOverlaySubtitle = computed(() => {
    const kind = this.dragKind();
    if (kind === 'url' || kind === 'text') {
      return this.platform.isDesktop
        ? this.i18n.t('app.dropUrlSubDesktop')
        : this.i18n.t('app.dropUrlSubWeb');
    }
    return this.i18n.t('app.dropFileSub');
  });

  private dragDepth = 0;
  private internalDrag = false;
  private lastDroppedUrl = '';
  private lastDroppedAt = 0;

  protected readonly navTabs = computed<readonly NavTab[]>(() => [
    { id: 'analyze', label: this.i18n.t('app.nav.analyze') },
    { id: 'wheel', label: this.i18n.t('app.nav.wheel') },
    { id: 'image', label: this.i18n.t('app.nav.image') },
    { id: 'gradient', label: this.i18n.t('app.nav.gradient') },
    { id: 'contrast', label: this.i18n.t('app.nav.contrast') },
    { id: 'explore', label: this.i18n.t('app.nav.explore') },
  ]);

  constructor() {
    let destroyed = false;
    let unlisten: (() => void) | null = null;
    this.destroyRef.onDestroy(() => {
      destroyed = true;
      unlisten?.();
    });
    void this.platform
      .onDroppedUrl((url) => {
        if (!destroyed) {
          this.analyzeDroppedUrl(url);
        }
      })
      .then((fn) => {
        if (destroyed) {
          fn();
        } else {
          unlisten = fn;
        }
      });
  }

  protected setSection(id: AppSection): void {
    this.store.activeSection.set(id);
  }

  protected toggleTheme(): void {
    this.theme.toggle();
  }

  protected onLanguageChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (isLanguageSetting(value)) {
      this.i18n.setLanguage(value);
    }
  }

  protected onEyedropper(): void {
    void this.store.pickEyedropperColor();
  }

  @HostListener('window:dragstart')
  protected onDragStart(): void {
    this.internalDrag = true;
  }

  @HostListener('window:dragend')
  protected onDragEnd(): void {
    this.internalDrag = false;
    this.resetDragState();
  }

  @HostListener('window:blur')
  protected onWindowBlur(): void {
    this.resetDragState();
  }

  @HostListener('window:dragenter', ['$event'])
  protected onDragEnter(event: DragEvent): void {
    if (this.internalDrag) return;
    const kind = classifyExternalDrag(event.dataTransfer);
    if (!kind || (kind === 'text' && this.isNonUrlEditableTarget(event.target))) return;
    event.preventDefault();
    applyCompatibleDropEffect(
      event.dataTransfer,
      kind === 'file' || kind === 'mixed' ? 'copy' : 'link',
    );
    this.dragDepth++;
    this.dragKind.set(kind);
  }

  @HostListener('window:dragover', ['$event'])
  protected onDragOver(event: DragEvent): void {
    if (this.internalDrag) return;
    const kind = classifyExternalDrag(event.dataTransfer);
    if (!kind || (kind === 'text' && this.isNonUrlEditableTarget(event.target))) return;
    event.preventDefault();
    applyCompatibleDropEffect(
      event.dataTransfer,
      kind === 'file' || kind === 'mixed' ? 'copy' : 'link',
    );
    if (this.dragKind() === null) {
      this.dragKind.set(kind);
    }
  }

  @HostListener('window:dragleave', ['$event'])
  protected onDragLeave(event: DragEvent): void {
    const activeKind = this.dragKind();
    if (!activeKind) return;
    if (activeKind === 'text' && this.isNonUrlEditableTarget(event.target)) return;
    event.preventDefault();
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (this.dragDepth === 0) {
      this.dragKind.set(null);
    }
  }

  @HostListener('window:drop', ['$event'])
  protected async onDrop(event: DragEvent): Promise<void> {
    if (this.internalDrag) {
      this.internalDrag = false;
      this.resetDragState();
      return;
    }

    const dt = event.dataTransfer;
    const kind = classifyExternalDrag(dt);
    if (!kind || (kind === 'text' && this.isNonUrlEditableTarget(event.target))) {
      this.resetDragState();
      return;
    }

    event.preventDefault();
    this.resetDragState();

    const droppedFiles = Array.from(dt?.files ?? []);
    const contentFiles = droppedFiles.filter(
      (file) => !isUrlShortcutFileName(file.name) && file.size > 0,
    );

    if (contentFiles.length > 0) {
      const payloads: FileInputPayload[] = await Promise.all(
        contentFiles.map(async (f) => ({
          name: f.name,
          mime: f.type || 'application/octet-stream',
          bytes: new Uint8Array(await f.arrayBuffer()),
        })),
      );
      await this.store.analyzeFiles(payloads);
      return;
    }

    const directUrl = extractUrlFromDataTransfer(dt);
    if (directUrl) {
      this.analyzeDroppedUrl(directUrl);
      return;
    }

    const shortcutFile = droppedFiles.find(
      (file) => isUrlShortcutFileName(file.name) && file.size > 0,
    );
    if (shortcutFile) {
      const bytes = new Uint8Array(await shortcutFile.arrayBuffer());
      const shortcutUrl = extractUrlFromShortcutFile({ name: shortcutFile.name, bytes });
      if (shortcutUrl) {
        this.analyzeDroppedUrl(shortcutUrl);
        return;
      }
    }

    if (droppedFiles.length > 0) {
      const payloads: FileInputPayload[] = await Promise.all(
        droppedFiles.map(async (f) => ({
          name: f.name,
          mime: f.type || 'application/octet-stream',
          bytes: new Uint8Array(await f.arrayBuffer()),
        })),
      );
      await this.store.analyzeFiles(payloads);
      return;
    }

    this.store.notify(this.i18n.t('app.dropFallbackToast'));
  }

  private analyzeDroppedUrl(url: string): void {
    const now = Date.now();
    if (url === this.lastDroppedUrl && now - this.lastDroppedAt < 500) {
      return;
    }
    this.lastDroppedUrl = url;
    this.lastDroppedAt = now;
    void this.store.analyzeUrl(url);
  }

  private resetDragState(): void {
    this.dragDepth = 0;
    this.dragKind.set(null);
  }

  private isNonUrlEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.id === 'cc-url-input') return false;
    const tag = target.tagName.toLowerCase();
    return (
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'editlicious-editor' ||
      target.isContentEditable
    );
  }
}
