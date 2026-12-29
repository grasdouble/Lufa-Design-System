import React, { useState } from 'react';

import { Button, Modal, Text } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return (
    <Modal
      trigger={<Button>Open terms</Button>}
      title="Terms of use"
      footer={
        <Button type="submit" form="terms-demo">
          Accept
        </Button>
      }
    >
      <form id="terms-demo" method="dialog">
        <Text>Read them before you accept them.</Text>
      </form>
    </Modal>
  );
}

export function ConfirmationDemo() {
  return (
    <Modal
      trigger={<Button variant="danger">Delete invoice</Button>}
      role="alertdialog"
      size="sm"
      title="Delete the invoice?"
      description="This cannot be undone."
      footer={
        <Button type="submit" form="delete-invoice-demo" variant="danger">
          Delete
        </Button>
      }
    >
      <form id="delete-invoice-demo" method="dialog">
        <Text>Its payments stay in the history.</Text>
      </form>
    </Modal>
  );
}

/** Controlled: the parent decides, and keeps the dialog open on a backdrop click. */
export function ControlledDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit profile</Button>
      <Modal
        open={open}
        title="Edit profile"
        onOpenChange={(next, reason) => {
          if (reason !== 'backdrop') setOpen(next);
        }}
        footer={<Button onClick={() => setOpen(false)}>Save</Button>}
      >
        <Text>Changes are saved when you press Save.</Text>
      </Modal>
    </>
  );
}
