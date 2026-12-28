/**
 * Test harness components for the PendingClose spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { FocusEvent } from 'react';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import {
  Button,
  createToastStore,
  DropdownMenu,
  DropdownMenuItem,
  Popover,
  Toaster,
  Tooltip,
} from '@grasdouble/lufa_design-system';

import { MaybeStrict } from '../support/overlay.harness';
import { useLog } from '../support/useLog';

export type Kind = 'Popover' | 'DropdownMenu';
export type Parent = 'uncontrolled' | 'uncontrolled in StrictMode' | 'controlled' | 'refuses dismiss';

type HarnessProps = { kind: Kind; parent: Parent; link?: boolean };

/** A popup, and a parent that follows its requests, refuses some of them, or leaves it alone. */
export function PendingCloseHarness({ kind, parent, link = false }: HarnessProps) {
  const log = useLog();
  const [open, setOpen] = useState(false);
  const state = {
    ...(parent.startsWith('uncontrolled') ? {} : { open }),
    onOpenChange: (next: boolean, reason: string) => {
      log.add(next, reason);
      if (parent !== 'refuses dismiss' || reason !== 'dismiss') setOpen(next);
    },
  };
  const trigger = link ? (
    <Button as="a" href="#trigger">
      Trigger
    </Button>
  ) : (
    <Button>Trigger</Button>
  );
  return (
    <div style={{ padding: '40px 40px 300px' }}>
      <MaybeStrict enabled={parent === 'uncontrolled in StrictMode'}>
        {kind === 'Popover' ? (
          <Popover aria-label="Popup" trigger={trigger} {...state}>
            Content
          </Popover>
        ) : (
          <DropdownMenu trigger={trigger} {...state}>
            <DropdownMenuItem>First</DropdownMenuItem>
            <DropdownMenuItem>Last</DropdownMenuItem>
          </DropdownMenu>
        )}
      </MaybeStrict>
      {log.output}
    </div>
  );
}

type OnFocusHarnessProps = {
  kind: Kind;
  parent: 'uncontrolled' | 'controlled' | 'refuses to close';
  /** What the trigger does when it gets the focus, from the time when the test sets `data-armed` on the body. */
  onFocus?: 'click' | 'setOpen(true)';
  strict: boolean;
};

/** A popup whose trigger acts on focus, in a page with another button. */
export function OnFocusHarness({ kind, parent, onFocus, strict }: OnFocusHarnessProps) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const handleFocus = ({ currentTarget }: FocusEvent<HTMLElement>) => {
    if (!('armed' in document.body.dataset)) return;
    if (onFocus === 'click') currentTarget.click();
    if (onFocus === 'setOpen(true)') setOpen(true);
  };
  const state = {
    ...(parent === 'uncontrolled' ? {} : { open }),
    onOpenChange: (next: boolean) => {
      if (next || parent !== 'refuses to close') setOpen(next);
    },
    trigger: <Button onFocus={handleFocus}>Trigger</Button>,
  };
  return (
    <div style={{ padding: '40px 40px 300px' }}>
      <MaybeStrict enabled={strict}>
        {kind === 'Popover' ? (
          <Popover aria-label="Popup" {...state}>
            Content
          </Popover>
        ) : (
          <DropdownMenu {...state}>
            <DropdownMenuItem>First</DropdownMenuItem>
          </DropdownMenu>
        )}
      </MaybeStrict>
      <button type="button" style={{ marginInlineStart: '400px' }} onClick={() => setCount(count + 1)}>
        Count {count}
      </button>
      <output data-testid="open">{String(open)}</output>
    </div>
  );
}

/** A popup whose trigger has a tooltip that the parent opens on focus, also when it comes back from the popup. */
export function TooltipTriggerHarness({ kind, refuses }: { kind: Kind; refuses: boolean }) {
  const [open, setOpen] = useState(false);
  const trigger = (
    <Tooltip
      open={open}
      onOpenChange={(next) => setOpen(next || refuses)}
      trigger={<Button onFocus={() => setOpen(true)}>Trigger</Button>}
    >
      Help
    </Tooltip>
  );
  return (
    <div style={{ padding: '100px 40px 300px' }}>
      {kind === 'Popover' ? (
        <Popover aria-label="Popup" trigger={trigger}>
          Content
        </Popover>
      ) : (
        <DropdownMenu trigger={trigger}>
          <DropdownMenuItem>First</DropdownMenuItem>
        </DropdownMenu>
      )}
      <output data-testid="open">{String(open)}</output>
    </div>
  );
}

const store = createToastStore();

/** A popover whose trigger shows a toast when it gets the focus back. */
export const ToastOnFocusHarness = ({ strict }: { strict: boolean }) => (
  <div>
    <MaybeStrict enabled={strict}>
      <Popover
        aria-label="Popup"
        trigger={
          <Button onFocus={() => 'armed' in document.body.dataset && store.show({ id: 'closed', title: 'Closed' })}>
            Trigger
          </Button>
        }
      >
        Content
      </Popover>
      <Toaster store={store} />
    </MaybeStrict>
  </div>
);

/** A popup that can never show, in a root outside the document, with a parent that refuses to close it. */
export function DisconnectedHarness({ kind }: { kind: Kind }) {
  const [requests, setRequests] = useState(0);
  useEffect(() => {
    const root = createRoot(document.createElement('div'));
    const state = {
      open: true,
      onOpenChange: () => setRequests((current) => current + 1),
      trigger: <Button>Trigger</Button>,
    };
    root.render(
      kind === 'Popover' ? (
        <Popover aria-label="Popup" {...state}>
          Content
        </Popover>
      ) : (
        <DropdownMenu {...state}>
          <DropdownMenuItem>First</DropdownMenuItem>
        </DropdownMenu>
      )
    );
    return () => root.unmount();
  }, [kind]);
  return (
    <div>
      <output data-testid="requests">{requests}</output>
    </div>
  );
}
