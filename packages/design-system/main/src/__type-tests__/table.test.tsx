/**
 * Type Tests for Table
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import { useRef } from 'react';

import { Table, TableSortHeader } from '../content';

export function TableTests({ optional }: { optional?: string }) {
  const tableRef = useRef<HTMLTableElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const body = (
    <tbody>
      <tr>
        <th scope="row">Ada</th>
      </tr>
    </tbody>
  );

  <Table ref={tableRef} caption="Invoices" hideCaption size="sm" id="invoices" aria-describedby="help" dir="rtl">
    {body}
  </Table>;
  <Table caption={<strong>Invoices</strong>}>{body}</Table>;

  // @ts-expect-error A table needs a caption.
  <Table>{body}</Table>;
  // @ts-expect-error The caption could be undefined.
  <Table caption={optional}>{body}</Table>;
  // @ts-expect-error A hidden caption is still required.
  <Table hideCaption>{body}</Table>;
  // @ts-expect-error The caption names the table.
  <Table caption="Invoices" aria-label="Other">
    {body}
  </Table>;
  // @ts-expect-error The caption names the table.
  <Table caption="Invoices" aria-labelledby="other">
    {body}
  </Table>;
  // @ts-expect-error A table needs rows.
  <Table caption="Invoices" />;
  // @ts-expect-error `xl` is not a size.
  <Table caption="Invoices" size="xl">
    {body}
  </Table>;
  // @ts-expect-error The ref is the table, not its wrapper.
  <Table ref={wrapperRef} caption="Invoices">
    {body}
  </Table>;
}

export function TableSortHeaderTests({ optional }: { optional?: string }) {
  const cellRef = useRef<HTMLTableCellElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  <TableSortHeader
    ref={cellRef}
    sort="ascending"
    onSortChange={(sort) => {
      sort satisfies 'ascending' | 'descending';
    }}
    colSpan={2}
    scope="colgroup"
  >
    Date
  </TableSortHeader>;
  <TableSortHeader sort="none" onSortChange={() => undefined}>
    Date
  </TableSortHeader>;

  // @ts-expect-error The parent sorts the rows.
  <TableSortHeader>Date</TableSortHeader>;
  // @ts-expect-error The label could be undefined.
  <TableSortHeader onSortChange={() => undefined}>{optional}</TableSortHeader>;
  // @ts-expect-error `sort` sets it.
  <TableSortHeader onSortChange={() => undefined} aria-sort="ascending">
    Date
  </TableSortHeader>;
  // @ts-expect-error The visible label is the name.
  <TableSortHeader onSortChange={() => undefined} aria-label="Sort by date">
    Date
  </TableSortHeader>;
  // @ts-expect-error `asc` is not an order.
  <TableSortHeader sort="asc" onSortChange={() => undefined}>
    Date
  </TableSortHeader>;
  // @ts-expect-error The ref is the cell, not its button.
  <TableSortHeader ref={buttonRef} onSortChange={() => undefined}>
    Date
  </TableSortHeader>;
}
