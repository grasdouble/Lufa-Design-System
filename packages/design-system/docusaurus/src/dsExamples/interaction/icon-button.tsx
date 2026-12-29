import React from 'react';

import { IconButton, Stack } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return (
    <Stack direction="horizontal" spacing="compact">
      <IconButton icon="search" label="Search" appearance="outline" />
      <IconButton icon="trash" label="Delete" variant="danger" />
      <IconButton icon="search" label="Searching" loading />
    </Stack>
  );
}

export function DisabledDemo() {
  return <IconButton icon="trash" label="Delete" variant="danger" disabled />;
}
