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
import { CssVariableEntry } from '../../core/color/color.models';

const ROW_HEIGHT = 42;
const px = (v: number) => new Size(v, 'px');

type VarDrawFn = (cell: HTMLDivElement, row: CssVariableEntry, dom: DomServiceIf) => void;

class VarCellRenderer implements CellRendererIf {
  constructor(
    private readonly draw: VarDrawFn,
    private readonly onClick?: (row: CssVariableEntry) => void,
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
    const row = areaModel.getRowByIndex(rowIndex) as CssVariableEntry | undefined;
    dom.addClass(cellDiv, 'cc-ge-cell');
    if (!row) return undefined;
    this.draw(cellDiv, row, dom);
    if (this.onClick) {
      const handler = () => this.onClick?.(row);
      cellDiv.addEventListener('click', handler);
      return () => cellDiv.removeEventListener('click', handler);
    }
    return undefined;
  }
}

/** Dedicated `@guiexpert/angular-table` view for extracted CSS Custom Properties (`--*`). */
@Component({
  selector: 'app-css-vars-table',
  imports: [TableSignalComponent],
  template: `
    <guiexpert-table-signal
      class="cc-table-host"
      [tableModel]="table.model"
      [tableOptions]="table.options"
      [(tableApi)]="api"
    />
  `,
  styleUrl: './css-vars-table.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CssVarsTableComponent {
  readonly variables = input.required<readonly CssVariableEntry[]>();
  readonly copyRequested = output<{ value: string; label: string }>();

  protected readonly api = signal<TableApi | undefined>(undefined);
  protected readonly table: { model: TableModelIf; options: TableOptionsIf };

  constructor() {
    this.table = this.buildTable();

    effect(() => {
      const api = this.api();
      const rows = this.variables();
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
      draw: VarDrawFn,
      onClick?: (row: CssVariableEntry) => void,
      minWidth?: Size,
    ) =>
      ColumnDef.create({
        property,
        headerLabel,
        width,
        minWidth,
        bodyRenderer: new VarCellRenderer(draw, onClick),
        headerClasses: start,
        bodyClasses: start,
      });

    const columnDefs = [
      makeCol(
        'resolvedHex',
        'Swatch',
        px(64),
        (cell, row, dom) => {
          const box = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(box, 'cc-tbl-swatch');
          dom.addClass(box, 'cc-swatch-surface');
          box.style.backgroundColor = row.rgbString;
          dom.appendChild(cell, box);
        },
        (row) => this.copyRequested.emit({ value: row.resolvedHex, label: 'HEX' }),
      ),
      makeCol(
        'name',
        'Custom Property',
        px(240),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-strong');
          dom.appendChild(span, dom.createText(row.name));
          span.title = `Click to copy var(${row.name})`;
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: `var(${row.name})`, label: 'CSS var' }),
      ),
      makeCol(
        'resolvedHex',
        'Resolved HEX',
        px(116),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-copy');
          dom.appendChild(span, dom.createText(row.resolvedHex));
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.resolvedHex, label: 'HEX' }),
      ),
      makeCol(
        'oklchString',
        'OKLCH',
        px(206),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-copy');
          dom.appendChild(span, dom.createText(row.oklchString));
          dom.appendChild(cell, span);
        },
        (row) => this.copyRequested.emit({ value: row.oklchString, label: 'OKLCH' }),
      ),
      makeCol(
        'rawValue',
        'Declared Value',
        px(210),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-muted');
          dom.appendChild(span, dom.createText(row.rawValue));
          span.title = row.rawValue;
          dom.appendChild(cell, span);
        },
        (row) =>
          this.copyRequested.emit({ value: `${row.name}: ${row.rawValue};`, label: 'Declaration' }),
      ),
      makeCol(
        'selector',
        'Selector / Context',
        new Size(1, 'weight'),
        (cell, row, dom) => {
          const span = dom.createElement<HTMLSpanElement>('span');
          dom.addClass(span, 'cc-tbl-source');
          const ctx = row.mediaQuery ? `${row.selector} · ${row.mediaQuery}` : row.selector;
          dom.appendChild(span, dom.createText(`${ctx} (${row.source})`));
          span.title = `${ctx} — ${row.source}`;
          dom.appendChild(cell, span);
        },
        undefined,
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
        noRowsText: 'No CSS custom properties found in this source.',
        loadingText: '…',
        loadingDelayInMs: 120,
      },
    };

    const body = new AreaModelObjectArrayWithColumndefs<CssVariableEntry>(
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
