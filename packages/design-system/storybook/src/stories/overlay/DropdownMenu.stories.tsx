import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  Button,
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  IconButton,
} from '@grasdouble/lufa_design-system';

/**
 * DropdownMenu Component - Menu of actions
 *
 * A menu of actions on the thing its trigger names, built from DropdownMenuItem, DropdownMenuGroup
 * and DropdownMenuSeparator.
 *
 * ## Features
 * - Keyboard: arrows, Home, End, letters, Enter and Space, Escape and Tab
 * - `onSelect` runs after the menu is closed and the focus is back on the trigger
 * - `preventDefault()` in `onClick` keeps the menu open
 * - `as="a"` items are links; disabled items can receive the focus but not be selected
 * - No submenus
 */
const meta = {
  title: '10. Overlay/DropdownMenu',
  component: DropdownMenu,
  parameters: { layout: 'padded' },
  args: {
    trigger: <Button>Actions</Button>,
    children: <DropdownMenuItem>Download</DropdownMenuItem>,
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: () => (
    <DropdownMenu trigger={<IconButton icon="menu" label="Actions on invoice 42" />}>
      <DropdownMenuItem icon="download">Download</DropdownMenuItem>
      <DropdownMenuItem as="a" href="/invoices/42">
        Open
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="danger">Delete</DropdownMenuItem>
    </DropdownMenu>
  ),
};

export const Groups: Story = {
  render: () => (
    <DropdownMenu trigger={<Button variant="secondary">Export</Button>}>
      <DropdownMenuGroup label="Format">
        <DropdownMenuItem>PDF</DropdownMenuItem>
        <DropdownMenuItem>CSV</DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem>Share link</DropdownMenuItem>
    </DropdownMenu>
  ),
};

export const DisabledItem: Story = {
  render: () => (
    <DropdownMenu trigger={<Button variant="secondary">Export</Button>}>
      <DropdownMenuItem icon="download">PDF</DropdownMenuItem>
      <DropdownMenuItem disabled>CSV, not available for this list</DropdownMenuItem>
    </DropdownMenu>
  ),
};
