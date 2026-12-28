/**
 * Test harness components for the DropdownMenu spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef, useRef, useState } from 'react';

import type { DropdownMenuProps } from '@grasdouble/lufa_design-system';
import {
  Button,
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Modal,
} from '@grasdouble/lufa_design-system';

import { MaybeStrict } from '../support/overlay.harness';
import { useLog } from '../support/useLog';

/** A menu of commands, between two buttons. `onSelect` reports what has the focus at that time. */
export function MenuHarness({
  strict = false,
  align,
  defaultOpen,
}: { strict?: boolean } & Pick<DropdownMenuProps, 'align' | 'defaultOpen'>) {
  const log = useLog();
  const trigger = useRef<HTMLButtonElement>(null);
  const select = (name: string) => () =>
    log.write(`${name}:${document.activeElement === trigger.current ? 'trigger' : 'elsewhere'}`);
  return (
    <div style={{ padding: '40px 40px 400px' }}>
      <MaybeStrict enabled={strict}>
        <button type="button">Before</button>
        <DropdownMenu
          align={align}
          defaultOpen={defaultOpen}
          trigger={<Button ref={trigger}>Actions</Button>}
          onOpenChange={log.add}
        >
          <DropdownMenuItem icon="download" onSelect={select('download')}>
            Download
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={select('duplicate')}>Duplicate</DropdownMenuItem>
          <DropdownMenuItem disabled onSelect={select('rename')}>
            Rename
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup label="Danger zone">
            <DropdownMenuItem tone="danger" onSelect={select('delete')}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenu>
        <button type="button" style={{ marginInlineStart: '400px' }}>
          After
        </button>
      </MaybeStrict>
      {log.output}
    </div>
  );
}

/** Controlled menu whose parent refuses every close. */
export function StubbornMenuHarness() {
  const log = useLog();
  return (
    <div>
      <DropdownMenu open trigger={<Button>Actions</Button>} onOpenChange={log.add}>
        <DropdownMenuItem onSelect={() => log.write('download')}>Download</DropdownMenuItem>
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
      </DropdownMenu>
      <button type="button">After</button>
      {log.output}
    </div>
  );
}

/** Opens a modal from an item. */
export function MenuToModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <DropdownMenu trigger={<Button>Actions</Button>}>
        <DropdownMenuItem onSelect={() => setOpen(true)}>Delete…</DropdownMenuItem>
      </DropdownMenu>
      <Modal open={open} onOpenChange={setOpen} title="Delete the invoice?">
        Content
      </Modal>
    </div>
  );
}

/** Mimics a client-side router link: navigates itself, except for a modified click. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'> & { to: string }>(
  ({ to, onClick, ...props }, ref) => (
    <a
      ref={ref}
      {...props}
      href={to}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        window.location.hash = `routed-${to.slice(1)}`;
      }}
    />
  )
);
RouterLink.displayName = 'RouterLink';

export function LinkMenuHarness() {
  const log = useLog();
  return (
    <div style={{ padding: '20px 20px 300px' }}>
      <DropdownMenu trigger={<Button>Go to</Button>} onOpenChange={log.add}>
        <DropdownMenuItem as="a" href="#invoices" onSelect={() => log.write('invoices')}>
          Invoices
        </DropdownMenuItem>
        <DropdownMenuItem as={RouterLink} to="#clients">
          Clients
        </DropdownMenuItem>
        <DropdownMenuItem as="a" href="#archive" disabled onSelect={() => log.write('archive')}>
          Archive
        </DropdownMenuItem>
        <DropdownMenuItem onClick={(event) => event.preventDefault()} onSelect={() => log.write('kept')}>
          Kept open
        </DropdownMenuItem>
      </DropdownMenu>
      {log.output}
    </div>
  );
}

/** Items to search: several start with the same letter, one is hidden. */
export function TypeaheadHarness() {
  return (
    <div>
      <DropdownMenu defaultOpen trigger={<Button>Animals</Button>}>
        {['Cat', 'Camel', 'Élan', 'Cow', 'Dog', 'Sea lion'].map((name) => (
          <DropdownMenuItem key={name}>{name}</DropdownMenuItem>
        ))}
        <DropdownMenuItem hidden>Zebra</DropdownMenuItem>
      </DropdownMenu>
    </div>
  );
}

/** A menu whose items arrive later. */
export function LateItemsHarness() {
  const [items, setItems] = useState<string[]>([]);
  return (
    <div>
      <DropdownMenu trigger={<Button>Recent</Button>}>
        {items.map((name) => (
          <DropdownMenuItem key={name}>{name}</DropdownMenuItem>
        ))}
        <DropdownMenuGroup label="Files" hidden={items.length > 0} />
      </DropdownMenu>
      <button type="button" onClick={() => setItems(['A', 'B'])}>
        Load
      </button>
    </div>
  );
}

/** Every variant, for the screenshot. The last item gets the focus. */
export function MenuVariantsHarness() {
  return (
    <div style={{ height: '100vh', padding: '24px', backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
      <DropdownMenu defaultOpen trigger={<Button>Actions</Button>}>
        <DropdownMenuItem icon="download">Download</DropdownMenuItem>
        <DropdownMenuItem as="a" href="#invoice">
          Open the invoice
        </DropdownMenuItem>
        <DropdownMenuItem disabled>Rename</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup label="Danger zone">
          <DropdownMenuItem tone="danger">Archive</DropdownMenuItem>
          <DropdownMenuItem icon="trash" tone="danger">
            Delete
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenu>
    </div>
  );
}
