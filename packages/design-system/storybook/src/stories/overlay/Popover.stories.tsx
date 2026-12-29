import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button, Checkbox, Popover, Stack, Text } from '@grasdouble/lufa_design-system';

/**
 * Popover Component - Content next to a button
 *
 * Non-modal content opened by a trigger. The page around it stays usable.
 *
 * ## Features
 * - A name is required: `aria-label` or `aria-labelledby`
 * - Closes with the reasons `trigger`, `dismiss` (Escape or a press outside) and `focus-out`
 * - Focus moves into it on open and returns to the trigger on close
 * - Controlled with `open` and `onOpenChange(open, reason)`
 */
const meta = {
  title: '10. Overlay/Popover',
  component: Popover,
  parameters: { layout: 'padded' },
  args: {
    trigger: <Button>Filters</Button>,
    'aria-label': 'Filters',
    children: <Text>Filter content</Text>,
  },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    trigger: <Button>Filters</Button>,
    'aria-label': 'Filters',
    children: (
      <Stack spacing="compact">
        <Checkbox label="Paid" />
        <Checkbox label="Overdue" />
      </Stack>
    ),
  },
};

export const WithTitle: Story = {
  render: () => (
    <Popover aria-labelledby="popover-export-title" trigger={<Button>Export</Button>}>
      <Stack spacing="compact">
        <Text id="popover-export-title">Export</Text>
        <Text>Export the list as a PDF.</Text>
      </Stack>
    </Popover>
  ),
};

export const Controlled: Story = {
  render: () => <ControlledPopover />,
};

function ControlledPopover() {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)} aria-label="Export" trigger={<Button>Export</Button>}>
      <Stack spacing="compact">
        <Text>Export the list as a PDF?</Text>
        <Button onClick={() => setOpen(false)}>Done</Button>
      </Stack>
    </Popover>
  );
}
