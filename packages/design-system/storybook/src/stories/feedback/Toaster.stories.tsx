import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button, createToastStore, Stack, Toaster } from '@grasdouble/lufa_design-system';

const store = createToastStore();

/**
 * Toaster Component - Transient Notifications
 *
 * A region that shows short messages from `createToastStore().show()`, from any module.
 *
 * ## Features
 * - Three visible toasts at a time; the others wait their turn
 * - Pauses on hover and keyboard focus, and when the page is hidden
 * - Errors and toasts with an action stay until dismissed
 * - Each toast has a dismiss button; the region has an accessible name
 * - Reduced motion removes the animation
 */
const meta = {
  title: '6. Feedback/Toaster',
  component: Toaster,
  parameters: { layout: 'padded' },
  argTypes: {
    duration: {
      control: 'number',
      description: 'Time on screen in milliseconds. Infinity disables expiry',
    },
    label: {
      control: 'text',
      description: 'Accessible name of the notification region',
    },
    dismissLabel: {
      control: 'text',
      description: 'Accessible name of each dismiss button',
    },
  },
  args: { store },
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Stack spacing="default">
      <Toaster {...args} />
      <Button onClick={() => store.show({ title: 'Saved', description: 'Your changes are stored.' })}>Save</Button>
    </Stack>
  ),
};

export const Variants: Story = {
  render: (args) => (
    <Stack spacing="default">
      <Toaster {...args} />
      <Button onClick={() => store.show({ title: 'Information', description: 'Sync runs every hour.' })}>Info</Button>
      <Button
        onClick={() => store.show({ title: 'Saved', variant: 'success', description: 'Your changes are stored.' })}
      >
        Success
      </Button>
      <Button
        onClick={() => store.show({ title: 'Slow connection', variant: 'warning', description: 'Retrying soon.' })}
      >
        Warning
      </Button>
      <Button
        onClick={() => store.show({ title: 'Save failed', variant: 'error', description: 'Check your network.' })}
      >
        Error
      </Button>
    </Stack>
  ),
};

export const WithAction: Story = {
  render: (args) => (
    <Stack spacing="default">
      <Toaster {...args} />
      <Button
        onClick={() =>
          store.show({
            title: 'Message deleted',
            action: { label: 'Undo', onAction: () => store.show({ title: 'Message restored' }) },
          })
        }
      >
        Delete a message
      </Button>
    </Stack>
  ),
};
