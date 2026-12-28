import type { Meta, StoryObj } from '@storybook/react-vite';

import { Input, Tab, TabList, TabPanel, Tabs, Text } from '@grasdouble/lufa_design-system';

/**
 * Tabs Component - Switches between views of one page
 *
 * Tabs, TabList, Tab and TabPanel. Each panel stays mounted; the content of the inactive ones is hidden.
 *
 * ## Features
 * - `activation="automatic"` (default) selects the tab the arrow keys reach
 * - `activation="manual"` selects with Enter or Space
 * - `onClick` runs before selection; `preventDefault()` keeps the current tab
 * - A disabled tab can receive the focus, but cannot be selected
 * - Tab, TabList and TabPanel throw when used outside Tabs
 */
const meta = {
  title: '9. Navigation/Tabs',
  component: Tabs,
  parameters: { layout: 'padded' },
  args: {
    defaultValue: 'profile',
    children: (
      <>
        <TabList aria-label="Account">
          <Tab value="profile">Profile</Tab>
          <Tab value="billing">Billing</Tab>
        </TabList>
        <TabPanel value="profile">
          <Text>Ada Lovelace, ada@example.com</Text>
        </TabPanel>
        <TabPanel value="billing">
          <Text>Your next invoice is on May 1.</Text>
        </TabPanel>
      </>
    ),
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Manual: Story = {
  args: { activation: 'manual' },
};

export const WithDisabledTab: Story = {
  render: () => (
    <Tabs defaultValue="profile">
      <TabList aria-label="Account">
        <Tab value="profile">Profile</Tab>
        <Tab value="billing" disabled>
          Billing
        </Tab>
        <Tab value="search">Search</Tab>
      </TabList>
      <TabPanel value="profile">
        <Text>Ada Lovelace, ada@example.com</Text>
      </TabPanel>
      <TabPanel value="billing">
        <Text>Your next invoice is on May 1.</Text>
      </TabPanel>
      <TabPanel value="search" tabIndex={-1}>
        <Input aria-label="Search invoices" />
      </TabPanel>
    </Tabs>
  ),
};
