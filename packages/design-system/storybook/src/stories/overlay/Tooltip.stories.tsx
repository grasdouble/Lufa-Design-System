import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button, IconButton, Stack, Tooltip } from '@grasdouble/lufa_design-system';

/**
 * Tooltip Component - Short text
 *
 * Short text shown while the pointer or the keyboard focus is on a focusable element.
 *
 * ## Features
 * - Plain string text only
 * - `purpose="description"` adds the text to the name; `purpose="label"` names a trigger with no text
 * - Opens on keyboard focus and after a delay on hover; never on touch
 * - Escape closes it, and nothing else
 * - `placement` sets the side of the trigger
 */
const meta = {
  title: '10. Overlay/Tooltip',
  component: Tooltip,
  parameters: { layout: 'padded' },
  args: { trigger: <Button>Publish</Button>, children: 'Visible to everyone' },
  argTypes: {
    children: { control: 'text', description: 'Short plain text' },
    purpose: {
      control: 'select',
      options: ['description', 'label'],
      description: 'description adds to the name; label names a trigger with no text',
    },
    placement: {
      control: 'select',
      options: ['top', 'bottom'],
      description: 'Side of the trigger',
    },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Placement: Story = {
  render: () => (
    <Stack direction="horizontal" spacing="compact">
      <Tooltip placement="top" trigger={<Button variant="secondary">Top</Button>}>
        Shown above
      </Tooltip>
      <Tooltip placement="bottom" trigger={<Button variant="secondary">Bottom</Button>}>
        Shown below
      </Tooltip>
    </Stack>
  ),
};

export const IconButtonTooltip: Story = {
  render: () => <IconButton icon="trash" label="Delete invoice 42" variant="danger" tooltip />,
};
