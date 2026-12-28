/**
 * Test harness components for the Popover spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

import type { PopoverProps } from '@grasdouble/lufa_design-system';
import { Button, Checkbox, DropdownMenu, DropdownMenuItem, Modal, Popover } from '@grasdouble/lufa_design-system';

import { Hydration, MaybeStrict } from '../support/overlay.harness';
import { useLog } from '../support/useLog';

type Reason = Parameters<NonNullable<PopoverProps['onOpenChange']>>[1];

type HarnessProps = {
  strict?: boolean;
  defaultOpen?: boolean;
  /** Reasons that the parent ignores. The popover is then controlled. */
  refuse?: Reason[];
};

/** A popover between two buttons. */
export function PopoverHarness({ strict = false, defaultOpen, refuse }: HarnessProps) {
  const log = useLog();
  const [open, setOpen] = useState(false);
  const state = refuse
    ? {
        open,
        onOpenChange: (next: boolean, reason: Reason) => {
          log.add(next, reason);
          if (!refuse.includes(reason)) setOpen(next);
        },
      }
    : { defaultOpen, onOpenChange: log.add };
  return (
    <div style={{ padding: '40px 40px 400px' }}>
      <MaybeStrict enabled={strict}>
        <button type="button">Before</button>
        <Popover aria-label="Filters" trigger={<Button>Filters</Button>} {...state}>
          <Checkbox label="Paid" />
          <Checkbox label="Sent" />
        </Popover>
        <button type="button" style={{ marginInlineStart: '400px' }}>
          After
        </button>
      </MaybeStrict>
      {log.output}
    </div>
  );
}

/** Closes from its content, and gives its element to the ref. */
export function ClosingPopoverHarness() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [element, setElement] = useState('');
  return (
    <div>
      <h2 id="title">Export</h2>
      <Popover
        ref={ref}
        id="export"
        className="consumer"
        aria-labelledby="title"
        trigger={<Button>Export</Button>}
        open={open}
        onOpenChange={setOpen}
      >
        <button
          type="button"
          onClick={() => {
            setElement(ref.current!.id);
            setOpen(false);
          }}
        >
          Apply
        </button>
      </Popover>
      <output data-testid="element">{element}</output>
    </div>
  );
}

/** A menu and a modal inside a popover. */
export function NestedPopoverHarness() {
  const log = useLog();
  return (
    <div>
      <Popover
        aria-label="Account"
        trigger={<Button>Account</Button>}
        onOpenChange={(open, reason) => log.add(open, `popover-${reason}`)}
      >
        <DropdownMenu trigger={<Button>Plan</Button>} onOpenChange={(open, reason) => log.add(open, `menu-${reason}`)}>
          <DropdownMenuItem>Free</DropdownMenuItem>
          <DropdownMenuItem>Team</DropdownMenuItem>
        </DropdownMenu>
        <Modal trigger={<Button>Delete</Button>} title="Delete the account?">
          Content
        </Modal>
      </Popover>
      {log.output}
    </div>
  );
}

/** A popover in the content of a modal. */
export function PopoverInModalHarness() {
  const log = useLog();
  return (
    <div>
      <Modal defaultOpen title="Settings" onOpenChange={(open, reason) => log.add(open, `modal-${reason}`)}>
        <Popover
          aria-label="Details"
          trigger={<Button>Details</Button>}
          onOpenChange={(open, reason) => log.add(open, `popover-${reason}`)}
        >
          Content
        </Popover>
      </Modal>
      {log.output}
    </div>
  );
}

/** Both open at once, one inside the other. */
export function NestedDefaultOpenHarness() {
  return (
    <div>
      <Modal defaultOpen title="Outer">
        <Popover defaultOpen aria-label="Middle" trigger={<Button>Middle</Button>}>
          <Popover defaultOpen aria-label="Inner" trigger={<Button>Inner</Button>}>
            Content
          </Popover>
        </Popover>
      </Modal>
    </div>
  );
}

export function PopoverHydrationHarness({ serverHtml }: { serverHtml: string }) {
  return (
    <Hydration serverHtml={serverHtml}>
      <Popover defaultOpen aria-label="Filters" trigger={<Button>Filters</Button>}>
        Content
      </Popover>
    </Hydration>
  );
}

/** Two popovers, to go from one to the other. */
export function TwoPopoversHarness({ children }: { children?: ReactNode }) {
  const log = useLog();
  return (
    <div style={{ padding: '20px' }}>
      {['First', 'Second'].map((name) => (
        <Popover
          key={name}
          aria-label={`${name} details`}
          trigger={<Button>{name}</Button>}
          onOpenChange={(open, reason) => log.add(open, `${name.toLowerCase()}-${reason}`)}
        >
          {name} content
        </Popover>
      ))}
      {children}
      {log.output}
    </div>
  );
}

/** Every variant, for the screenshot. */
export function PopoverVariantsHarness() {
  return (
    <div style={{ padding: '32px', height: '420px', backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
      <Popover defaultOpen aria-label="Filters" trigger={<Button>Filters</Button>}>
        <p style={{ marginTop: 0 }}>Text that wraps when it is longer than the maximum width of the popover.</p>
        <Popover
          defaultOpen
          aria-label="Period"
          align="end"
          trigger={
            <Button appearance="outline" variant="neutral">
              Period
            </Button>
          }
        >
          Last month
        </Popover>
      </Popover>
    </div>
  );
}
