import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CuratedPalette } from '../../core/color/color.models';
import { I18nService } from '../../core/i18n/i18n.service';
import { PaletteStore } from '../../core/state/palette.store';

@Component({
  selector: 'app-explore-view',
  templateUrl: './explore-view.html',
  styleUrl: './explore-view.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExploreViewComponent {
  protected readonly store = inject(PaletteStore);
  protected readonly i18n = inject(I18nService);

  protected readonly search = signal('');
  protected readonly selectedCategory = signal<string>('All');

  protected readonly categories = computed<readonly string[]>(() => {
    const cats = new Set<string>(['All']);
    if (this.store.savedPalettes().length > 0) {
      cats.add('Saved');
    }
    for (const p of this.store.allPalettes()) {
      cats.add(p.category);
    }
    return Array.from(cats);
  });

  protected readonly filteredPalettes = computed<readonly CuratedPalette[]>(() => {
    const cat = this.selectedCategory();
    const q = this.search().trim().toLowerCase();
    return this.store.allPalettes().filter((p) => {
      if (cat !== 'All' && p.category !== cat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        this.i18n.categoryLabel(p.category).toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.colors.some((c) => c.toLowerCase().includes(q))
      );
    });
  });

  protected onCopySwatch(hex: string): void {
    void this.store.copyValue(hex, 'HEX');
  }

  protected onLoadInWheel(palette: CuratedPalette): void {
    this.store.sendToWheel(palette.colors, palette.name);
  }

  protected onLoadInAnalyze(palette: CuratedPalette): void {
    this.store.loadColorsIntoAnalyze(palette.colors, palette.name);
  }

  protected onLoadInGradient(palette: CuratedPalette): void {
    this.store.sendToGradient(palette.colors);
  }

  protected onLoadInContrast(palette: CuratedPalette): void {
    this.store.sendToContrast(
      palette.colors[0] ?? '#000000',
      palette.colors[palette.colors.length - 1] ?? '#ffffff',
    );
  }

  protected onDeleteSaved(palette: CuratedPalette): void {
    this.store.deleteSavedPalette(palette.id);
  }
}
