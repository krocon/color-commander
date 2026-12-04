import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { TableSignalComponent } from '@guiexpert/angular-table';
import {
  AreaIdent,
  AreaModelIf,
  AreaModelObjectArrayWithColumndefs,
  CellRendererIf,
  ColumnDef,
  DomServiceIf,
  RendererCleanupFnType,
  SelectionModel,
  Size,
  TableApi,
  TableFactory,
  TableModelIf,
  TableOptions,
  TableOptionsIf,
} from '@guiexpert/table';
import { ColorInfo } from '../../core/color/color.models';

const ROW_HEIGHT = 44;
const px = (v: number) => new Size(v, 'px');

type DrawFn = (cell: HTMLDivElement, row: ColorInfo, dom: DomServiceIf) => void;

class ColorCellRenderer implements CellRendererIf {
  constructor(
    private readonly draw: DrawFn,
    private readonly onClickValue?: (row: ColorInfo) => void,
  ) {}

  render(
    cellDiv: HTMLDivElement,
    rowIndex: number,
    _c: number,
    _a: AreaIdent,
    areaModel: AreaModelIf,
    _v: unknown,
    dom: DomServiceIf,
  ): RendererCleanupFnType | undefined {
    const row = areaModel.getRowByIndex(rowIndex) as ColorInfo | undefined;
    dom.addClass(cellDiv, 'cc-ge-cell');
    if (!row) return undefined;
    this.draw(cellDiv, row, dom);
    if (this.onClickValue) {
      const handler = () => this.onClickValue?.(row);
      cellDiv.addEventListener('click', handler);
      return () => cellDiv.removeEventListener('click', handler);
    }
    return undefined;
  }
}

/**
 * Interactive high-density color inspector table powered by `@guiexpert/angular-table`.
 * Click any format cell to copy its value immediately; click the swatch to inspect/focus.
 */
@Component({
  selector: 'app-color-table',
  imports: [TableSignalComponent],
  template: `
    <guiexpert-table-signal
      class="cc-table-host"
      [tableModel]="table.model"
      [tableOptions]="table.options"
      [(tableApi)]="api"
    />
  `,
  styleUrl: './color-table.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorTableComponent {
  readonly colors = input.required<readonly ColorInfo[]>();
  readonly copyRequested = output<{ value: string; label: string }>();
  readonly selectRequested = output<ColorInfo>();

  protected readonly api = signal<TableApi | undefined>(undefined);
  protected readonly table: { model: TableModelIf; options: TableOptionsIf };

  constructor() {
    this.table = this.buildTable();

    effect(() => {
      const api = this.api();
      const rows = this.colors();
      if (api) {
        untracked(() => {
          api.setRows([...rows]);
          api.repaintHard();
        });
      }
    });
  }

  private buildTable(): { model: TableModelIf; options: TableOptionsIf } {
    const start = ['ge-table-text-align-start'];
    const makeCol = (
      property: string,
      headerLabel: string,
      width: Size,
      draw: DrawFn,
      onClick?: (row: ColorInfo) => void,
      minWidth?: Size,
    ) =>
      ColumnDef.create({
        property,
        headerLabel,
        width,
        minWidth,
        bodyRenderer: new ColorCellRenderer(draw, onClick),
        headerClasses: start,
        bodyClasses: start,
      });

    const columnDefs = [
      makeCol(
        'hex',
        'Swatch',
        px(68),
        (cell, row, dom) => {
          const box = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(box, 'cc-tbl-swatch');
          dom.addClass(box, 'cc-swatch-surface');
          box.style.backgroundColor = row.rgbString;
          box.title = `Select ${row.hexAlpha}`;
          dom.appendChild(cell, box);
        },
        (row) => this.selectRequested.emit(row),
      ),
      makeCol(
        'hexAlpha',
        'HEX',
        px(108),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-strong');
          dom.appendChild(span, dom.createText(row.hexAlpha));
          span.title = 'Click to copy HEX';
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.hexAlpha, label: 'HEX' }),
      ),
      makeCol(
        'rgbString',
        'RGB / RGBA',
        px(166),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-copy');
          dom.appendChild(span, dom.createText(row.rgbString));
          span.title = 'Click to copy RGB';
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.rgbString, label: 'RGB' }),
      ),
      makeCol(
        'oklchString',
        'OKLCH',
        px(208),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-copy');
          dom.appendChild(span, dom.createText(row.oklchString));
          span.title = 'Click to copy OKLCH';
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.oklchString, label: 'OKLCH' }),
      ),
      makeCol(
        'hslString',
        'HSLA',
        px(164),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-copy');
          dom.appendChild(span, dom.createText(row.hslString));
          span.title = 'Click to copy HSLA';
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.hslString, label: 'HSLA' }),
      ),
      makeCol(
        'tailwind',
        'Tailwind',
        px(126),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-tw');
          const prefix = row.tailwind.exact ? '' : '≈ ';
          dom.appendChild(span, dom.createText(`${prefix}${row.tailwind.name}`));
          span.title = `Closest Tailwind token (${row.tailwind.hex})`;
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.tailwind.name, label: 'Tailwind' }),
      ),
      makeCol(
        'contrastOnWhite',
        'W / B Contrast',
        px(124),
        (cell, row, dom) => {
          const wrap = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(wrap, 'cc-tbl-contrast');
          dom.appendChild(
            wrap,
            dom.createText(`${row.contrastOnWhite.toFixed(1)} · ${row.contrastOnBlack.toFixed(1)}`),
          );
          dom.appendChild(cell, wrap);
        },
        (row) => this.selectRequested.emit(row),
      ),
      makeCol('count', 'Hits', px(68), (cell, row, dom) => {
        const span = dom.createElement<HTMLSpanElement>('span');
        dom.addClass(span, 'cc-tbl-muted');
        const label = row.percent !== undefined ? `${row.percent}%` : String(row.count);
        dom.appendChild(span, dom.createText(label));
        dom.appendChild(cell, span);
      }),
      makeCol(
        'sources',
        'Variables & Sources',
        new Size(1, 'weight'),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-source');
          const text = [...row.variables, ...row.sources].join(' · ');
          dom.appendChild(span, dom.createText(text || '—'));
          span.title = text;
          dom.appendChild(cell, span);
        },
        (row) => {
          if (row.variables[0]) {
            this.copyRequested.emit({ value: `var(${row.variables[0]})`, label: 'CSS var' });
          } else {
            this.selectRequested.emit(row);
          }
        },
        px(180),
      ),
    ];

    const options: TableOptionsIf = {
      ...new TableOptions(),
      defaultRowHeights: { header: 34, body: ROW_HEIGHT, footer: 0 },
      hoverColumnVisible: false,
      hoverRowVisible: true,
      verticalBorderVisible: false,
      horizontalBorderVisible: true,
      headerSeparatorBorderVisible: true,
      getSelectionModel: () => new SelectionModel('none', 'single'),
      overlayOptions: {
        noRowsText: 'No colors match the current filter.',
        loadingText: '…',
        loadingDelayInMs: 120,
      },
    };

    const body = new AreaModelObjectArrayWithColumndefs<ColorInfo>(
      'body',
      [],
      columnDefs,
      ROW_HEIGHT,
    );

    const model = TableFactory.createTableModel({
      bodyAreaModel: body,
      columnDefs,
      tableOptions: options,
    });

    return { model, options };
  }
}
