import React from 'react';

import { Spinner, Stack, Text } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return <Spinner label="Loading results" />;
}

export function DecorativeDemo() {
  return (
    <Stack direction="horizontal" spacing="compact" align="center">
      <Spinner decorative size="sm" />
      <Text>Saving your changes</Text>
    </Stack>
  );
}
