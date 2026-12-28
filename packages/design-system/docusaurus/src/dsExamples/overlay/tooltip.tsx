import React from 'react';

import { Button, IconButton, Stack, Tooltip } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return <Tooltip trigger={<Button>Publish</Button>}>Visible to everyone</Tooltip>;
}

export function PlacementDemo() {
  return (
    <Stack direction="horizontal" spacing="compact">
      <Tooltip trigger={<Button variant="secondary">Save draft</Button>}>Keeps your changes</Tooltip>
      <Tooltip placement="bottom" trigger={<Button variant="secondary">Preview</Button>}>
        Opens in a new view
      </Tooltip>
    </Stack>
  );
}

export function IconButtonDemo() {
  return <IconButton icon="trash" label="Delete invoice 42" variant="danger" tooltip />;
}
