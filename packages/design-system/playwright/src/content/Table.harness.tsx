/**
 * Test harness components for the Table spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { CSSProperties } from 'react';
import { useRef, useState } from 'react';

import type { TableProps, TableSortHeaderProps } from '@grasdouble/lufa_design-system';
import { Table, TableSortHeader, VisuallyHidden } from '@grasdouble/lufa_design-system';

import { Hydration, MaybeStrict } from '../support/overlay.harness';
import { useLog } from '../support/useLog';

const noop = () => undefined;
const PAGE: CSSProperties = { padding: '16px', backgroundColor: 'var(--lufa-semantic-ui-background-page)' };

/** Column headers, a row header in each row, and a footer. */
const CONTENT = (
  <>
    <thead>
      <tr>
        <th scope="col">Invoice</th>
        <th scope="col">Client</th>
        <th scope="col" style={{ textAlign: 'end' }}>
          Amount
        </th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">42</th>
        <td>Ada</td>
        <td style={{ textAlign: 'end' }}>100</td>
      </tr>
      <tr>
        <th scope="row">43</th>
        <td>Grace</td>
        <td style={{ textAlign: 'end' }}>200</td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">Total</th>
        <td />
        <td style={{ textAlign: 'end' }}>300</td>
      </tr>
    </tfoot>
  </>
);

export const TableHarness = ({
  strict = false,
  ...props
}: { strict?: boolean } & Pick<TableProps, 'size' | 'hideCaption' | 'dir'>) => (
  <div style={PAGE}>
    <MaybeStrict enabled={strict}>
      <Table caption="Invoices" {...props}>
        {CONTENT}
      </Table>
    </MaybeStrict>
  </div>
);

/** A table in a box whose width and content change. The box is as wide as the table needs at first. */
export function OverflowHarness({
  strict = false,
  hideCaption,
  dir,
  initialWidth = 600,
}: { strict?: boolean; initialWidth?: number } & Pick<TableProps, 'hideCaption' | 'dir'>) {
  const [width, setWidth] = useState(initialWidth);
  const [text, setText] = useState('Short');
  return (
    <div style={PAGE}>
      <button type="button" onClick={() => setWidth(160)}>
        Narrow
      </button>
      <button type="button" onClick={() => setWidth(600)}>
        Wide
      </button>
      <button type="button" onClick={() => setText('Unbreakable'.repeat(12))}>
        Long
      </button>
      <button type="button" onClick={() => setText('Short')}>
        Short
      </button>
      <div data-testid="box" style={{ width }}>
        <MaybeStrict enabled={strict}>
          <Table caption="Invoices" hideCaption={hideCaption} dir={dir} data-testid="table">
            <thead>
              <tr>
                <th scope="col">Invoice number</th>
                <th scope="col">Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">42</th>
                <td>{text}</td>
              </tr>
            </tbody>
          </Table>
        </MaybeStrict>
      </div>
      <button type="button">After</button>
    </div>
  );
}

/** A caption much longer than the table, visible or hidden, with a content that fits. */
export const LongCaptionHarness = ({ hideCaption, dir }: Pick<TableProps, 'hideCaption' | 'dir'>) => (
  <div style={{ width: '200px' }}>
    <Table caption={`Invoices ${'unbreakablecaption'.repeat(6)}`} hideCaption={hideCaption} dir={dir}>
      <tbody>
        <tr>
          <td>A</td>
        </tr>
      </tbody>
    </Table>
  </div>
);

const WIDTHS = [160, 333.5, 400.75, 500.33];
/** Positions that make the browser round the two edges of the same box differently. */
const OFFSETS = [0, 0.25, 0.33, 0.5, 0.75];
/** Difference between the width that the content needs and the one of its place. */
const DIFFERENCES = [-1, -0.5, -0.25, 0, 0.5, 1, 1.5, 2, 5];
/** Inline padding of a cell in the default size. */
const CELL_PADDING = 32;

/** Tables that almost fit, or almost do not, at sizes and positions that are not whole pixels. */
export const FractionalHarness = ({ dir }: Pick<TableProps, 'dir'>) => (
  <div dir={dir}>
    {WIDTHS.flatMap((width) =>
      OFFSETS.flatMap((offset) =>
        DIFFERENCES.map((difference) => (
          <div
            key={`${width} ${offset} ${difference}`}
            data-case={`${width}px at ${offset}, ${difference}`}
            style={{ width, marginInlineStart: offset }}
          >
            <Table caption="Invoices" hideCaption>
              <tbody>
                <tr>
                  <td>
                    <div style={{ width: width - CELL_PADDING + difference, height: '1px' }} />
                  </td>
                </tr>
              </tbody>
            </Table>
          </div>
        ))
      )
    )}
  </div>
);

/** A table that fits, with a cell that does not hold its content. */
export const SpillHarness = () => (
  <div style={{ width: '300px' }}>
    <Table caption="Invoices">
      <tbody>
        <tr>
          <td>
            <div style={{ width: '100px' }}>
              <div style={{ width: '600px' }}>Content</div>
            </div>
          </td>
        </tr>
      </tbody>
    </Table>
  </div>
);

/** A hidden text at the far end of a table much wider than its place. */
export const HiddenTextHarness = () => (
  <Table caption="Invoices" hideCaption>
    <tbody>
      <tr>
        <td>
          <div style={{ width: '900px' }}>Client</div>
        </td>
        <td>
          <VisuallyHidden>Paid</VisuallyHidden>
        </td>
      </tr>
    </tbody>
  </Table>
);

/** A text field that is half out of its place. It can keep its `mousedown` events for itself. */
export const FieldHarness = ({ stopsMouseDown = false }: { stopsMouseDown?: boolean }) => (
  <div style={{ width: '200px' }}>
    <Table caption="Invoices">
      <tbody>
        <tr>
          <td>
            <div style={{ width: '80px' }}>Client</div>
          </td>
          <td>
            <input
              aria-label="Notes"
              defaultValue="Some long notes"
              style={{ width: '200px' }}
              onMouseDown={(event) => stopsMouseDown && event.stopPropagation()}
            />
          </td>
        </tr>
      </tbody>
    </Table>
  </div>
);

/** Five sortable columns and nothing else, in a place of a given width. */
export const RingHarness = ({ size, dir, width }: Pick<TableProps, 'size' | 'dir'> & { width: number }) => (
  <div style={{ width, padding: '16px' }}>
    <Table caption="Invoices" hideCaption size={size} dir={dir}>
      <thead>
        <tr>
          {['Client', 'Country', 'Reference', 'Amount', 'Date'].map((name) => (
            <TableSortHeader key={name} onSortChange={noop} style={name === 'Date' ? { textAlign: 'end' } : undefined}>
              {name}
            </TableSortHeader>
          ))}
        </tr>
      </thead>
    </Table>
  </div>
);

/** Shows where the ref and the props go. */
export function TablePropsHarness() {
  const ref = useRef<HTMLTableElement>(null);
  const [tag, setTag] = useState('');
  return (
    <div>
      <Table
        ref={ref}
        caption="Invoices"
        id="invoices"
        data-testid="table"
        aria-describedby="help"
        className="consumer"
        style={{ marginBlockStart: '7px' }}
        dir="rtl"
      >
        {CONTENT}
      </Table>
      <p id="help">Without taxes.</p>
      <button type="button" onClick={() => setTag(ref.current?.tagName ?? 'nothing')}>
        Read ref
      </button>
      <output data-testid="ref">{tag}</output>
    </div>
  );
}

/** A table of the consumer inside a cell. */
export const NestedTableHarness = () => (
  <Table caption="Outer" size="lg">
    <tbody>
      <tr>
        <td data-testid="outer">
          <table>
            <tbody>
              <tr>
                <td data-testid="inner">Plain</td>
              </tr>
            </tbody>
          </table>
        </td>
      </tr>
    </tbody>
  </Table>
);

const ROWS = [
  { client: 'Grace', amount: 200 },
  { client: 'Ada', amount: 300 },
  { client: 'Linus', amount: 100 },
];
type Column = keyof (typeof ROWS)[number];

/** Two sortable columns and a plain one. The parent sorts the rows. */
export function SortHarness({ strict = false }: { strict?: boolean }) {
  const log = useLog();
  const [order, setOrder] = useState<{ column: Column; sort: 'ascending' | 'descending' }>();
  const rows = order
    ? [...ROWS].sort((a, b) => (a[order.column] > b[order.column] ? 1 : -1) * (order.sort === 'ascending' ? 1 : -1))
    : ROWS;
  const header = (column: Column): Pick<TableSortHeaderProps, 'sort' | 'onSortChange'> => ({
    sort: order?.column === column ? order.sort : 'none',
    onSortChange: (sort) => {
      log.write(`${column}:${sort}`);
      setOrder({ column, sort });
    },
  });
  return (
    <div style={PAGE}>
      <MaybeStrict enabled={strict}>
        <Table caption="Invoices">
          <thead>
            <tr>
              <TableSortHeader {...header('client')}>Client</TableSortHeader>
              <TableSortHeader {...header('amount')} style={{ textAlign: 'end' }}>
                Amount
              </TableSortHeader>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ client, amount }) => (
              <tr key={client}>
                <th scope="row">{client}</th>
                <td style={{ textAlign: 'end' }}>{amount}</td>
                <td>None</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </MaybeStrict>
      {log.output}
    </div>
  );
}

/** The three orders, and where the ref and the props go. */
export function SortStatesHarness() {
  const ref = useRef<HTMLTableCellElement>(null);
  const [tag, setTag] = useState('');
  return (
    <div style={PAGE}>
      <Table caption="Orders">
        <thead>
          <tr>
            <TableSortHeader onSortChange={noop}>Unsorted</TableSortHeader>
            <TableSortHeader sort="ascending" onSortChange={noop}>
              Up
            </TableSortHeader>
            <TableSortHeader ref={ref} sort="descending" onSortChange={noop} id="down" className="consumer" colSpan={2}>
              Down
            </TableSortHeader>
          </tr>
        </thead>
      </Table>
      <button type="button" onClick={() => setTag(ref.current?.id ?? 'nothing')}>
        Read ref
      </button>
      <output data-testid="ref">{tag}</output>
    </div>
  );
}

/** Same tree as the one rendered by the spec in Node. It overflows its box once it is hydrated. */
export const TableHydrationHarness = ({ serverHtml }: { serverHtml: string }) => (
  <div style={{ width: '120px' }}>
    <Hydration serverHtml={serverHtml}>
      <Table caption="Invoices" hideCaption>
        <tbody>
          <tr>
            <td>{'Unbreakable'.repeat(6)}</td>
          </tr>
        </tbody>
      </Table>
    </Hydration>
  </div>
);

/** Every variant, for the screenshot. */
export const TableVariantsHarness = () => (
  <div style={{ ...PAGE, display: 'grid', gap: '24px', width: '560px' }}>
    {(['sm', 'md', 'lg'] as const).map((size) => (
      <Table key={size} caption={`Size ${size}`} size={size}>
        {CONTENT}
      </Table>
    ))}
    <Table caption="Hidden caption" hideCaption>
      <thead>
        <tr>
          <TableSortHeader onSortChange={noop}>Client</TableSortHeader>
          <TableSortHeader sort="ascending" onSortChange={noop}>
            Date
          </TableSortHeader>
          <TableSortHeader sort="descending" onSortChange={noop} style={{ textAlign: 'end' }}>
            Amount
          </TableSortHeader>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Ada</th>
          <td>May 1</td>
          <td style={{ textAlign: 'end' }}>100</td>
        </tr>
      </tbody>
    </Table>
    <Table caption="Right to left" dir="rtl">
      {CONTENT}
    </Table>
    <div style={{ width: '200px' }}>
      <Table caption="Wider than its place">{CONTENT}</Table>
    </div>
  </div>
);
