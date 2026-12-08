import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  InjectionToken,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { ThemeService } from '../../core/theme/theme.service';

export const EDITOR_URL = '/editlicious/editlicious-editor.js';

export const EDITOR_LOADER = new InjectionToken<() => Promise<unknown>>('EDITOR_LOADER', {
  providedIn: 'root',
  factory: () => {
    let loading: Promise<unknown> | null = null;
    const url = EDITOR_URL;
    return () => (loading ??= import(/* @vite-ignore */ url));
  },
});

interface EditorElement extends HTMLElement {
  getValue(): Promise<string>;
}

/**
 * Thin wrapper around `<editlicious-editor>` (Rust/WASM code editor web component)
 * with built-in inline color swatches, live light/dark sync, and textarea fallback.
 */
@Component({
  selector: 'app-code-editor',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (ready()) {
      <editlicious-editor
        #editor
        class="editor"
        scheme="none"
        [attr.color-scheme]="theme.resolved()"
        [attr.ui-language]="i18n.locale()"
        line-numbers="absolute"
        word-wrap
        color-swatches
        [attr.language]="language()"
        [attr.readonly]="readonly() ? '' : null"
        [attr.aria-label]="label()"
        [value]="value()"
        (ed-change)="onChanged()"
      ></editlicious-editor>
    } @else {
      <textarea
        class="editor plain"
        spellcheck="false"
        [attr.aria-label]="label()"
        [readOnly]="readonly()"
        [value]="value()"
        (input)="onPlainInput($event)"
      ></textarea>
    }
  `,
  styleUrl: './code-editor.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodeEditorComponent {
  readonly value = input('');
  readonly language = input<string | null>('CSS');
  readonly readonly = input(false);
  readonly label = input.required<string>();
  readonly valueChange = output<string>();

  protected readonly theme = inject(ThemeService);
  protected readonly i18n = inject(I18nService);
  protected readonly ready = signal(false);

  private readonly editor = viewChild<ElementRef<EditorElement>>('editor');
  private pending = 0;

  constructor() {
    inject(EDITOR_LOADER)()
      .then(() => this.ready.set(true))
      .catch(() => this.ready.set(false));
  }

  protected async onChanged(): Promise<void> {
    const el = this.editor()?.nativeElement;
    if (!el || this.readonly()) return;
    const seq = ++this.pending;
    const text = await el.getValue();
    if (seq === this.pending) {
      this.valueChange.emit(text);
    }
  }

  protected onPlainInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.valueChange.emit(target.value);
  }
}
