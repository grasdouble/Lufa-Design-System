import { useState } from 'react';

import { Table, TableSortHeader } from '@grasdouble/lufa_design-system';

type Invoice = { number: string; client: string; date: string; amount: number };
type SortOrder = 'ascending' | 'descending';
type Sort = { column: 'client' | 'amount'; order: SortOrder };

const invoices: Invoice[] = [
  { number: 'INV-101', client: 'Ada', date: '2026-03-02', amount: 1200 },
  { number: 'INV-102', client: 'Grace', date: '2026-03-09', amount: 850 },
  { number: 'INV-103', client: 'Linus', date: '2026-03-15', amount: 2300 },
  { number: 'INV-104', client: 'Margaret', date: '2026-03-21', amount: 430 },
];

/** The consumer sorts the rows; Table only shows them. */
function sortInvoices(sort: Sort | null): Invoice[] {
  if (!sort) return invoices;
  const direction = sort.order === 'ascending' ? 1 : -1;
  return [...invoices].sort((a, b) =>
    sort.column === 'amount' ? (a.amount - b.amount) * direction : a.client.localeCompare(b.client) * direction
  );
}

/**
 * Sortable table. Sorting the Client or Amount column reorders the rows.
 */
export function LiveDemo() {
  const [sort, setSort] = useState<Sort | null>(null);
  const rows = sortInvoices(sort);
  const clientSort = sort?.column === 'client' ? sort.order : 'none';
  const amountSort = sort?.column === 'amount' ? sort.order : 'none';

  return (
    <Table caption="Invoices">
      <thead>
        <tr>
          <th scope="col">Number</th>
          <TableSortHeader sort={clientSort} onSortChange={(order) => setSort({ column: 'client', order })}>
            Client
          </TableSortHeader>
          <th scope="col">Date</th>
          <TableSortHeader
            sort={amountSort}
            onSortChange={(order) => setSort({ column: 'amount', order })}
            style={{ textAlign: 'end' }}
          >
            Amount
          </TableSortHeader>
        </tr>
      </thead>
      <tbody>
        {rows.map((invoice) => (
          <tr key={invoice.number}>
            <th scope="row">{invoice.number}</th>
            <td>{invoice.client}</td>
            <td>{invoice.date}</td>
            <td style={{ textAlign: 'end' }}>{invoice.amount.toLocaleString('en-US')}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/**
 * The table is wider than its container, so the scrolling region takes focus and can be scrolled from the keyboard.
 */
export function WideDemo() {
  return (
    <Table caption="Shipments" style={{ maxWidth: '20rem' }}>
      <thead>
        <tr>
          <th scope="col">Shipment</th>
          <th scope="col">Carrier</th>
          <th scope="col">Origin</th>
          <th scope="col">Destination</th>
          <th scope="col">Status</th>
          <th scope="col" style={{ textAlign: 'end' }}>
            Weight (kg)
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">SHP-2201</th>
          <td>Northwind</td>
          <td>Lyon</td>
          <td>Porto</td>
          <td>In transit</td>
          <td style={{ textAlign: 'end' }}>12.4</td>
        </tr>
        <tr>
          <th scope="row">SHP-2202</th>
          <td>Contoso</td>
          <td>Oslo</td>
          <td>Bergen</td>
          <td>Delivered</td>
          <td style={{ textAlign: 'end' }}>3.1</td>
        </tr>
      </tbody>
    </Table>
  );
}
