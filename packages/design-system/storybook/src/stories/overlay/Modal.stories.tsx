import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button, Modal, Stack, Text } from '@grasdouble/lufa_design-system';

/**
 * Modal Component - Dialog
 *
 * A dialog built on the native `dialog` element. Opens from a trigger, or from `open`.
 *
 * ## Features
 * - Focus moves into the dialog and returns to the opener when it closes
 * - Tab stays inside the dialog; Escape closes the topmost one
 * - Page does not scroll behind the dialog
 * - `alertdialog` for destructive confirmations, with a description
 * - Controlled with `open` and `onOpenChange(open, reason)`; the parent decides whether to close
 */
const meta = {
  title: '10. Overlay/Modal',
  component: Modal,
  parameters: { layout: 'padded' },
  args: { trigger: <Button>Open dialog</Button>, title: 'Terms of use' },
  argTypes: {
    title: { control: 'text', description: 'Visible title, names the dialog' },
    hideTitle: { control: 'boolean', description: 'Visually hides the title; it stays the name' },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl'],
      description: 'Width of the panel',
    },
    role: {
      control: 'select',
      options: ['dialog', 'alertdialog'],
      description: 'alertdialog requires a description',
    },
    closeLabel: { control: 'text', description: 'Accessible name of the close button' },
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    trigger: <Button>Open dialog</Button>,
    title: 'Terms of use',
    size: 'md',
    children: (
      <form id="terms-playground" method="dialog">
        <Text>Read them before you accept them.</Text>
      </form>
    ),
    footer: (
      <Button type="submit" form="terms-playground">
        Accept
      </Button>
    ),
  },
};

export const Sizes: Story = {
  args: { trigger: <Button>Open dialog</Button>, title: 'Terms of use', children: 'Dialog content' },
  render: () => (
    <Stack direction="horizontal" spacing="compact">
      <Modal trigger={<Button>Small</Button>} title="Small" size="sm">
        <Text>Narrow panel.</Text>
      </Modal>
      <Modal trigger={<Button>Large</Button>} title="Large" size="lg">
        <Text>Wide panel.</Text>
      </Modal>
    </Stack>
  ),
};

export const Confirmation: Story = {
  args: { trigger: <Button>Open dialog</Button>, title: 'Delete project?', children: 'Dialog content' },
  render: () => (
    <Modal
      trigger={<Button variant="danger">Delete invoice</Button>}
      role="alertdialog"
      size="sm"
      title="Delete the invoice?"
      description="This cannot be undone."
      footer={
        <Button type="submit" form="delete-invoice-story" variant="danger">
          Delete
        </Button>
      }
    >
      <form id="delete-invoice-story" method="dialog">
        <Text>Its payments stay in the history.</Text>
      </form>
    </Modal>
  ),
};
