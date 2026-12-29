import React, { useState } from 'react';

import { Button, Checkbox, Popover, Stack, Text } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return (
    <Popover aria-label="Filters" trigger={<Button>Filters</Button>}>
      <Stack spacing="compact">
        <Checkbox label="Paid" />
        <Checkbox label="Overdue" />
      </Stack>
    </Popover>
  );
}

/** Controlled: the content closes the popover with its own button. */
export function ControlledDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)} aria-label="Export" trigger={<Button>Export</Button>}>
      <Stack spacing="compact">
        <Text>Export the list as a PDF?</Text>
        <Button onClick={() => setOpen(false)}>Done</Button>
      </Stack>
    </Popover>
  );
}
