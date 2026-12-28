import React, { useState } from 'react';

import {
  Button,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  IconButton,
  Modal,
  Stack,
  Text,
} from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  const [message, setMessage] = useState('Choose an action.');
  return (
    <Stack spacing="compact">
      <DropdownMenu trigger={<IconButton icon="menu" label="Actions on invoice 42" />}>
        <DropdownMenuItem icon="download" onSelect={() => setMessage('Downloading invoice 42.')}>
          Download
        </DropdownMenuItem>
        <DropdownMenuItem as="a" href="/docs/overlay/modal">
          Open the Modal page
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger" onSelect={() => setMessage('Invoice 42 is deleted.')}>
          Delete
        </DropdownMenuItem>
      </DropdownMenu>
      <Text>{message}</Text>
    </Stack>
  );
}

/** A Modal opened from an item. */
export function ModalDemo() {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <DropdownMenu trigger={<IconButton icon="menu" label="Actions on invoice 42" />}>
        <DropdownMenuItem variant="danger" onSelect={() => setConfirming(true)}>
          Delete
        </DropdownMenuItem>
      </DropdownMenu>
      <Modal
        open={confirming}
        onOpenChange={(next) => setConfirming(next)}
        role="alertdialog"
        size="sm"
        title="Delete the invoice?"
        description="This cannot be undone."
        footer={
          <Button variant="danger" onClick={() => setConfirming(false)}>
            Delete
          </Button>
        }
      >
        <Text>Its payments stay in the history.</Text>
      </Modal>
    </>
  );
}

export function DisabledDemo() {
  const [message, setMessage] = useState('Choose a format.');
  return (
    <Stack spacing="compact">
      <DropdownMenu trigger={<Button variant="secondary">Export</Button>}>
        <DropdownMenuItem icon="download" onSelect={() => setMessage('Exporting as PDF.')}>
          PDF
        </DropdownMenuItem>
        <DropdownMenuItem disabled>CSV, not available for this list</DropdownMenuItem>
      </DropdownMenu>
      <Text>{message}</Text>
    </Stack>
  );
}
