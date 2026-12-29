import React from 'react';

import { Button, createToastStore, Stack, Toaster } from '@grasdouble/lufa_design-system';

const toasts = createToastStore();

/** One Toaster per store on the page. Toasts shown from any module appear in it. */
export function LiveDemo() {
  return (
    <Stack spacing="default">
      <Toaster store={toasts} />
      <Stack direction="horizontal" spacing="compact">
        <Button
          onClick={() => toasts.show({ title: 'Saved', variant: 'success', description: 'Your changes are stored.' })}
        >
          Show a success
        </Button>
        <Button
          variant="danger"
          onClick={() => toasts.show({ title: 'Save failed', variant: 'error', description: 'Check your network.' })}
        >
          Show an error
        </Button>
        <Button
          appearance="outline"
          variant="neutral"
          onClick={() =>
            toasts.show({
              title: 'Message deleted',
              action: { label: 'Undo', onAction: () => toasts.show({ title: 'Message restored' }) },
            })
          }
        >
          Show with an action
        </Button>
      </Stack>
    </Stack>
  );
}
