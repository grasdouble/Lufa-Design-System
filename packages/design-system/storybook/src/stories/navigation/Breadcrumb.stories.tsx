import type { Meta, StoryObj } from '@storybook/react-vite';

import { Breadcrumb, BreadcrumbItem } from '@grasdouble/lufa_design-system';

/**
 * Breadcrumb Component - Path to the current page
 *
 * A `nav` landmark with an ordered list of BreadcrumbItem elements. The last item is the current page.
 *
 * ## Features
 * - `current` sets `aria-current="page"`; without a link it is text, out of the tab order
 * - `as` takes a router link, and the other props go to it
 * - `aria-label` names the landmark, and defaults to `Breadcrumb`
 */
const meta = {
  title: '9. Navigation/Breadcrumb',
  component: Breadcrumb,
  parameters: { layout: 'padded' },
  args: {
    children: <BreadcrumbItem current>Invoice 42</BreadcrumbItem>,
  },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbItem href="/">Home</BreadcrumbItem>
      <BreadcrumbItem href="/invoices">Invoices</BreadcrumbItem>
      <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const CurrentWithoutLink: Story = {
  render: () => (
    <Breadcrumb aria-label="Documentation path">
      <BreadcrumbItem href="/docs">Docs</BreadcrumbItem>
      <BreadcrumbItem href="/docs/navigation">Navigation</BreadcrumbItem>
      <BreadcrumbItem current>Breadcrumb</BreadcrumbItem>
    </Breadcrumb>
  ),
};
