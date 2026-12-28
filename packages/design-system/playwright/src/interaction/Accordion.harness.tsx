/**
 * Test harness components for the Accordion spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useState } from 'react';

import { Accordion } from '@grasdouble/lufa_design-system';

/** Keeps the open state in the parent, which can also change it without the summary. */
export function ControlledAccordionHarness() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen((current) => !current)}>
        Toggle
      </button>
      <Accordion summary="Question" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
        Answer
      </Accordion>
      <output data-testid="state">{open ? 'open' : 'closed'}</output>
    </div>
  );
}
