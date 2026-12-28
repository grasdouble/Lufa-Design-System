import { useState } from 'react';

import { Input, Stack, Tab, TabList, TabPanel, Tabs, Text } from '@grasdouble/lufa_design-system';

/**
 * Automatic activation: the arrow keys move focus and select the tab they reach.
 * The Search panel starts with a control, so it has `tabIndex={-1}`.
 */
export function LiveDemo() {
  return (
    <Tabs defaultValue="profile">
      <TabList aria-label="Account">
        <Tab value="profile">Profile</Tab>
        <Tab value="billing">Billing</Tab>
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
  );
}

/**
 * Manual activation: the arrow keys only move focus. Enter or Space selects the tab.
 */
export function ManualDemo() {
  return (
    <Tabs defaultValue="summary" activation="manual">
      <TabList aria-label="Report">
        <Tab value="summary">Summary</Tab>
        <Tab value="details">Details</Tab>
      </TabList>
      <TabPanel value="summary">
        <Text>Totals for March.</Text>
      </TabPanel>
      <TabPanel value="details">
        <Text>Line items for March.</Text>
      </TabPanel>
    </Tabs>
  );
}

/**
 * Controlled value: the state holds the selected tab. The content of each panel renders only while it is selected.
 */
export function ControlledDemo() {
  const [value, setValue] = useState('billing');
  return (
    <Stack spacing="compact">
      <Text>Selected tab: {value}</Text>
      <Tabs value={value} onValueChange={setValue}>
        <TabList aria-label="Account">
          <Tab value="profile">Profile</Tab>
          <Tab value="billing">Billing</Tab>
        </TabList>
        <TabPanel value="profile">{value === 'profile' && <Text>Ada Lovelace, ada@example.com</Text>}</TabPanel>
        <TabPanel value="billing">{value === 'billing' && <Text>Your next invoice is on May 1.</Text>}</TabPanel>
      </Tabs>
    </Stack>
  );
}
