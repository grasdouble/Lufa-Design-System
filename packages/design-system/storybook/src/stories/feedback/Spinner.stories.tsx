import type { Meta, StoryObj } from '@storybook/react-vite';

import { Spinner, Stack, Text } from '@grasdouble/lufa_design-system';

/**
 * Spinner Component - Busy Indicator
 *
 * A turning icon that shows work in progress.
 *
 * ## Features
 * - Sizes: xs, sm, md, lg, xl
 * - `label` gives the status region a text, announced politely
 * - `decorative` removes the role and the text: use it beside text that already says the same
 * - Icon hidden from assistive technology
 * - Reduced motion stops the turn, so pair the spinner with visible text
 */
const meta = {
  title: '6. Feedback/Spinner',
  component: Spinner,
  parameters: { layout: 'padded' },
  args: { size: 'md' },
  argTypes: {
    size: {
      control: 'select',
      options: ['xs', 'sm', 'md', 'lg', 'xl'],
      description: 'Icon size',
    },
    label: {
      control: 'text',
      description: 'Status text, announced politely. Mutually exclusive with decorative',
    },
    decorative: {
      control: 'boolean',
      description: 'Hides the spinner from assistive technology. Mutually exclusive with label',
    },
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { size: 'md', label: 'Loading results' },
};

export const Sizes: Story = {
  args: { decorative: true },
  render: () => (
    <Stack spacing="default">
      <Spinner size="xs" decorative />
      <Spinner size="sm" decorative />
      <Spinner size="md" decorative />
      <Spinner size="lg" decorative />
      <Spinner size="xl" decorative />
    </Stack>
  ),
};

export const WithLabel: Story = {
  args: { label: 'Loading results' },
  render: () => <Spinner label="Loading results" />,
};

export const DecorativeBesideText: Story = {
  args: { decorative: true },
  render: () => (
    <Stack direction="horizontal" spacing="compact" align="center">
      <Spinner decorative size="sm" />
      <Text>Saving your changes</Text>
    </Stack>
  ),
};
