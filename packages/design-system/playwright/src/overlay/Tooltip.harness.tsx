/**
 * Test harness components for the Tooltip spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useCallback, useRef, useState } from 'react';

import type { TooltipProps } from '@grasdouble/lufa_design-system';
import {
  Button,
  DropdownMenu,
  DropdownMenuItem,
  IconButton,
  Modal,
  Popover,
  Tooltip,
} from '@grasdouble/lufa_design-system';

import { Hydration, MaybeStrict } from '../support/overlay.harness';
import { useLog } from '../support/useLog';

/** A tooltip in the middle of the page, with something to focus on both sides. */
export function TooltipHarness({ strict = false, ...props }: { strict?: boolean } & Partial<TooltipProps>) {
  const log = useLog();
  return (
    <div style={{ padding: '120px', height: '2000px' }}>
      <MaybeStrict enabled={strict}>
        <button type="button">Before</button>
        <Tooltip trigger={<Button>Publish</Button>} onOpenChange={log.add} {...props}>
          Visible to everyone
        </Tooltip>
        <button type="button">After</button>
      </MaybeStrict>
      {log.output}
    </div>
  );
}

/** A trigger that already has a description, handlers and a callback ref of its own. */
export function OwnedTriggerHarness() {
  const log = useLog();
  const [renders, setRenders] = useState(0);
  const attached = useRef<string[]>([]);
  const [refCalls, setRefCalls] = useState('');
  const ref = useCallback((element: HTMLButtonElement | null) => {
    attached.current.push(element ? element.tagName : 'null');
  }, []);
  return (
    <div style={{ padding: '120px' }}>
      <p id="help">Saved a minute ago.</p>
      <Tooltip
        trigger={
          <Button
            ref={ref}
            aria-describedby="help"
            onPointerEnter={() => log.write('enter')}
            onFocus={() => log.write('focus')}
            onClick={() => log.write('click')}
          >
            Publish
          </Button>
        }
      >
        Visible to everyone
      </Tooltip>
      <button
        type="button"
        onClick={() => {
          setRenders(renders + 1);
          setRefCalls(attached.current.join(' '));
        }}
      >
        Render
      </button>
      {log.output}
      <output data-testid="ref">{refCalls}</output>
    </div>
  );
}

/** Controlled tooltip whose parent refuses every change. */
export function FixedTooltipHarness({ open }: { open: boolean }) {
  const log = useLog();
  return (
    <div style={{ padding: '120px' }}>
      <Tooltip trigger={<Button>Publish</Button>} open={open} onOpenChange={log.add}>
        Visible to everyone
      </Tooltip>
      {log.output}
    </div>
  );
}

export function TooltipInModalHarness() {
  return (
    <div>
      <Modal trigger={<Button>Open</Button>} title="Settings">
        <Tooltip trigger={<Button>Publish</Button>}>Visible to everyone</Tooltip>
      </Modal>
    </div>
  );
}

/** One button that opens a modal, and shows a tooltip. */
export function ModalTriggerHarness({ nested }: { nested: 'IconButton' | 'Tooltip' }) {
  return (
    <div style={{ padding: '120px' }}>
      <Modal
        title="Settings"
        trigger={
          nested === 'IconButton' ? (
            <IconButton icon="settings" label="Open settings" tooltip />
          ) : (
            <Tooltip trigger={<Button>Open settings</Button>}>For this project</Tooltip>
          )
        }
      >
        Content
      </Modal>
    </div>
  );
}

/** One button that opens a menu or a popover, and shows a tooltip. */
export function SharedTriggerHarness({ kind, nested }: { kind: 'menu' | 'popover'; nested: 'IconButton' | 'Tooltip' }) {
  const log = useLog();
  const ref = useRef<HTMLButtonElement>(null);
  const trigger =
    nested === 'IconButton' ? (
      <IconButton ref={ref} icon="menu" label="Invoice actions" tooltip />
    ) : (
      <Tooltip trigger={<Button ref={ref}>Actions</Button>}>Invoice actions</Tooltip>
    );
  return (
    <div style={{ padding: '120px' }}>
      {kind === 'menu' ? (
        <DropdownMenu trigger={trigger} onOpenChange={log.add}>
          <DropdownMenuItem onSelect={() => log.write(`download:${document.activeElement === ref.current}`)}>
            Download
          </DropdownMenuItem>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenu>
      ) : (
        <Popover aria-label="Details" trigger={trigger} onOpenChange={log.add}>
          <button type="button">Inside</button>
        </Popover>
      )}
      {log.output}
    </div>
  );
}

/** A tooltip in a paragraph, as rendered on the server. */
export function TooltipHydrationHarness({ serverHtml }: { serverHtml: string }) {
  return (
    <Hydration serverHtml={serverHtml}>
      <p>
        Status: <Tooltip trigger={<Button>Draft</Button>}>Visible to you only</Tooltip>
      </p>
    </Hydration>
  );
}

/** Every variant, for the screenshot. */
export function TooltipVariantsHarness() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        justifyItems: 'center',
        gap: '96px 24px',
        padding: '96px 32px',
        width: '720px',
        backgroundColor: 'var(--lufa-semantic-ui-background-page)',
      }}
    >
      <Tooltip defaultOpen trigger={<Button>Top</Button>}>
        Visible to everyone
      </Tooltip>
      <Tooltip defaultOpen placement="bottom" trigger={<Button>Bottom</Button>}>
        Visible to everyone
      </Tooltip>
      <Tooltip defaultOpen purpose="label" trigger={<Button iconLeft="search" />}>
        Search
      </Tooltip>
      <Tooltip defaultOpen placement="bottom" trigger={<Button>Long</Button>}>
        A longer text wraps on several lines instead of growing across the page, up to the maximum width.
      </Tooltip>
    </div>
  );
}
