import type { Meta, StoryObj } from '@storybook/react-vite';

import { IconButton, Stack } from '@grasdouble/lufa_design-system';

/**
 * IconButton Component - Icon-only Action
 *
 * A square button that shows only an icon. Built on Button.
 *
 * ## Features
 * - `label` is required and becomes the accessible name
 * - Appearance, variant, size, radius and loading as on Button
 * - Target of at least 32px
 * - Polymorphic `as`
 * - Children, iconLeft, iconRight, fullWidth and aria-label/aria-labelledby are not allowed
 */
const meta = {
  title: '6. Interaction/IconButton',
  component: IconButton,
  parameters: { layout: 'padded' },
  args: { icon: 'search', label: 'Search' },
  argTypes: {
    icon: { control: 'text', description: 'Icon shown in the button' },
    label: { control: 'text', description: 'Accessible name, required' },
    appearance: {
      control: 'select',
      options: ['solid', 'outline', 'ghost'],
      description: 'Visual style, as on Button',
    },
    variant: {
      control: 'select',
      options: ['neutral', 'primary', 'danger'],
      description: 'Colour role, as on Button',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Square side equal to the Button height',
    },
    loading: { control: 'boolean', description: 'Loading state; disables interaction' },
    disabled: { control: 'boolean', description: 'Disabled state' },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { icon: 'search', label: 'Search', appearance: 'ghost', variant: 'neutral', size: 'md' },
};

export const Appearances: Story = {
  render: () => (
    <Stack direction="horizontal" spacing="compact">
      <IconButton icon="search" label="Search" appearance="solid" />
      <IconButton icon="search" label="Search" appearance="outline" />
      <IconButton icon="search" label="Search" appearance="ghost" />
    </Stack>
  ),
};

export const States: Story = {
  render: () => (
    <Stack direction="horizontal" spacing="compact">
      <IconButton icon="trash" label="Delete" variant="danger" />
      <IconButton icon="trash" label="Delete" variant="danger" disabled />
      <IconButton icon="search" label="Searching" loading />
    </Stack>
  ),
};

export const WithTooltip: Story = {
  render: () => <IconButton icon="trash" label="Delete" variant="danger" tooltip />,
};
