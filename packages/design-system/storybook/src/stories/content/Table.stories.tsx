import type { Meta, StoryObj } from '@storybook/react-vite';

import { Table } from '@grasdouble/lufa_design-system';

/**
 * Table Component - Native table with a caption and sortable headers
 *
 * `caption` is required and names the table. You write the rows; Table does not sort them.
 *
 * ## Features
 * - `hideCaption` hides the caption visually, and keeps it for assistive technology
 * - `TableSortHeader` cycles ascending, descending; `sort="none"` is the default
 * - The scrolling region is a tab stop only while the table overflows
 * - No row selection, sticky header, virtualisation, empty state or loading state
 */
const meta = {
  title: '5. Content/Table',
  component: Table,
  parameters: { layout: 'padded' },
  args: {
    caption: 'Invoices',
    children: (
      <>
        <thead>
          <tr>
            <th scope="col">Number</th>
            <th scope="col">Client</th>
            <th scope="col" style={{ textAlign: 'end' }}>
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">INV-101</th>
            <td>Ada</td>
            <td style={{ textAlign: 'end' }}>1,200</td>
          </tr>
          <tr>
            <th scope="row">INV-102</th>
            <td>Grace</td>
            <td style={{ textAlign: 'end' }}>850</td>
          </tr>
        </tbody>
      </>
    ),
  },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const HiddenCaption: Story = {
  args: { hideCaption: true },
};
