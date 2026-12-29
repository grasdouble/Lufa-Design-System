/**
 * Test harness components for the Modal spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import type { ModalProps } from '@grasdouble/lufa_design-system';
import { Button, Modal, Spinner } from '@grasdouble/lufa_design-system';

import { Strict } from '../support/Strict';

type Reason = Parameters<NonNullable<ModalProps['onOpenChange']>>[1];

/** Collects the calls of `onOpenChange` and shows them. */
function useLog() {
  const [entries, setEntries] = useState<string[]>([]);
  return {
    add: (open: boolean, reason: string) =>
      setEntries((current) => [...current, `${open ? 'open' : 'close'}:${reason}`]),
    output: <output data-testid="log">{entries.join(' ')}</output>,
  };
}

/** A page taller than the viewport, so that the scroll lock can be observed. */
const Page = ({ children }: { children: ReactNode }) => (
  <div style={{ height: '3000px' }}>
    <button type="button">Before</button>
    {children}
    <button type="button">After</button>
  </div>
);

/** Uncontrolled modal with its trigger. Every prop can be replaced. */
export function UncontrolledModalHarness({ strict = false, ...props }: { strict?: boolean } & Partial<ModalProps>) {
  const log = useLog();
  const page = (
    <Page>
      <Modal
        trigger={<Button>Terms</Button>}
        title="Terms of use"
        footer={<Button>Accept</Button>}
        {...(props as object)}
        onOpenChange={log.add}
      >
        <p>Read them before you accept them.</p>
        <a href="#details">Details</a>
      </Modal>
      {log.output}
    </Page>
  );
  return strict ? <Strict>{page}</Strict> : page;
}

/** Controlled modal whose parent ignores the listed reasons. */
export function ControlledModalHarness({ refuse = [], strict = false }: { refuse?: Reason[]; strict?: boolean }) {
  const log = useLog();
  const [open, setOpen] = useState(false);
  const page = (
    <Page>
      <button type="button" onClick={() => setOpen(true)}>
        Edit
      </button>
      <Modal
        open={open}
        title="Edit profile"
        onOpenChange={(next, reason) => {
          log.add(next, reason);
          if (!refuse.includes(reason)) setOpen(next);
        }}
      >
        <form method="dialog">
          <input aria-label="Name" />
          <Button type="submit">Save</Button>
        </form>
      </Modal>
      {log.output}
    </Page>
  );
  return strict ? <Strict>{page}</Strict> : page;
}

/** Removes an open modal from the tree instead of closing it. */
export function UnmountedModalHarness({ strict = false }: { strict?: boolean }) {
  const [shown, setShown] = useState(false);
  const page = (
    <Page>
      <button type="button" onClick={() => setShown(true)}>
        Show
      </button>
      {shown && (
        <Modal open title="Session">
          <Button onClick={() => setShown(false)}>Leave</Button>
        </Modal>
      )}
      <Modal trigger={<Button>Other</Button>} title="Other modal">
        Content
      </Modal>
    </Page>
  );
  return strict ? <Strict>{page}</Strict> : page;
}

/** Each row holds its own modal, which disappears with the row when it is deleted. */
export function DeletedRowHarness() {
  const [rows, setRows] = useState(['Invoice 1', 'Invoice 2']);
  const [open, setOpen] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <div>
      <h2 ref={heading} tabIndex={-1}>
        Invoices
      </h2>
      {rows.map((row) => (
        <div key={row}>
          <Modal
            open={open === row}
            onOpenChange={(next) => setOpen(next ? row : undefined)}
            trigger={<Button>{`Delete ${row}`}</Button>}
            role="alertdialog"
            title={`Delete ${row}?`}
            description="This cannot be undone."
            returnFocusRef={heading}
            footer={
              <Button onClick={() => setRows((current) => current.filter((other) => other !== row))}>Delete</Button>
            }
          >
            {row}
          </Modal>
        </div>
      ))}
    </div>
  );
}

/** A confirmation inside a form: it closes alone, or together with the form. */
export function NestedModalHarness() {
  const log = useLog();
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return (
    <Page>
      <Modal
        trigger={<Button>Edit</Button>}
        open={outer}
        title="Edit profile"
        onOpenChange={(open, reason) => {
          log.add(open, `outer-${reason}`);
          setOuter(open);
        }}
      >
        <Modal
          trigger={<Button>Discard</Button>}
          open={inner}
          size="sm"
          title="Discard changes?"
          onOpenChange={(open, reason) => {
            log.add(open, `inner-${reason}`);
            setInner(open);
          }}
          footer={
            <Button
              onClick={() => {
                setInner(false);
                setOuter(false);
              }}
            >
              Discard both
            </Button>
          }
        >
          Your changes are not saved.
        </Modal>
      </Modal>
      {log.output}
    </Page>
  );
}

/** Two independent modals opened one after the other, then closed in the order they were opened. */
export function OverlappingModalsHarness() {
  const [first, setFirst] = useState(false);
  const [second, setSecond] = useState(false);
  return (
    <Page>
      <button
        type="button"
        onClick={() => {
          setFirst(true);
          setSecond(true);
        }}
      >
        Open both
      </button>
      <Modal open={first} title="First">
        First content
      </Modal>
      <Modal open={second} title="Second" onOpenChange={setSecond}>
        <Button onClick={() => setFirst(false)}>Close the first</Button>
      </Modal>
      <output data-testid="states">{`${first} ${second}`}</output>
    </Page>
  );
}

/** Focus goes to the field, and the submit button is outside its form. */
export function FormModalHarness() {
  const [submitted, setSubmitted] = useState('');
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  return (
    <div>
      <Modal
        trigger={<Button>Rename</Button>}
        open={open}
        onOpenChange={setOpen}
        title="Rename"
        initialFocusRef={field}
        footer={
          <Button type="submit" form="rename">
            Save
          </Button>
        }
      >
        <form
          id="rename"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(field.current!.value);
            setOpen(false);
          }}
        >
          <input ref={field} aria-label="Name" />
          <input type="file" aria-label="Picture" />
        </form>
      </Modal>
      <output data-testid="submitted">{submitted}</output>
    </div>
  );
}

/** Content taller than the viewport, in a page of either direction. */
export function LongModalHarness({ dir }: { dir?: 'ltr' | 'rtl' }) {
  const log = useLog();
  return (
    <div dir={dir}>
      <Modal defaultOpen title="Terms of use" footer={<Button>Accept</Button>} onOpenChange={log.add}>
        {Array.from({ length: 20 }, (_, index) => (
          <p key={index}>Section {index + 1} with averyveryveryveryveryveryverylongwordthatdoesnotfit</p>
        ))}
      </Modal>
      {log.output}
    </div>
  );
}

/** A spinner turns without end in the content, which must not delay the exit. */
export function BusyModalHarness() {
  return (
    <div>
      <Modal trigger={<Button>Load</Button>} title="Loading">
        <Spinner label="Loading results" />
      </Modal>
    </div>
  );
}

/** Trigger with its own click handler, which can prevent the opening. */
export function GuardedTriggerHarness() {
  const [guarded, setGuarded] = useState(true);
  const [clicks, setClicks] = useState(0);
  return (
    <div>
      <Modal
        trigger={
          <Button
            onClick={(event) => {
              setClicks((count) => count + 1);
              if (guarded) event.preventDefault();
            }}
          >
            Open
          </Button>
        }
        title="Guarded"
      >
        Content
      </Modal>
      <button type="button" onClick={() => setGuarded(false)}>
        Unlock
      </button>
      <output data-testid="clicks">{clicks}</output>
    </div>
  );
}

/** Gives the dialog element to the ref, and every native prop to the dialog. */
export function NativePropsHarness() {
  const ref = useRef<HTMLDialogElement>(null);
  const [events, setEvents] = useState<string[]>([]);
  const add = (name: string) => (event: { currentTarget: Element }) => {
    const entry = `${name}:${event.currentTarget === ref.current ? 'ref' : 'other'}`;
    setEvents((current) => [...current, entry]);
  };
  return (
    <div>
      <Modal
        ref={ref}
        trigger={<Button>Open</Button>}
        title="Native"
        id="native"
        className="consumer"
        style={{ opacity: 0.9 }}
        data-testid="dialog"
        onPointerDown={add('pointerdown')}
        onClick={add('click')}
        onCancel={add('cancel')}
      >
        Content
      </Modal>
      <output data-testid="events">{events.join(' ')}</output>
    </div>
  );
}

/** Hydrates server markup in its own root and reports what React had to repair. */
export function ModalHydrationHarness({ serverHtml }: { serverHtml: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const host = hostRef.current!;
    host.innerHTML = serverHtml;
    const root = hydrateRoot(
      host,
      <div>
        <Modal defaultOpen trigger={<Button>Terms</Button>} title="Terms of use">
          Content
        </Modal>
      </div>,
      {
        onRecoverableError: (error) =>
          setErrors((current) => [...current, error instanceof Error ? error.message : String(error)]),
      }
    );
    return () => root.unmount();
  }, [serverHtml]);

  return (
    <div>
      <div ref={hostRef} />
      <output data-testid="hydration-errors">{errors.length === 0 ? 'none' : errors.join(' | ')}</output>
    </div>
  );
}

/** Renders its content in a viewport of its own, with the styles, theme and mode of the page. */
function Viewport({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const ref = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const target = ref.current!.contentDocument!;
    for (const { name, value } of document.documentElement.attributes) target.documentElement.setAttribute(name, value);
    for (const sheet of document.querySelectorAll('style, link[rel="stylesheet"]')) {
      target.head.append(sheet.cloneNode(true));
    }
    target.body.style.backgroundColor = 'var(--lufa-semantic-ui-background-page)';
    const root = createRoot(target.body.appendChild(target.createElement('div')));
    root.render(children);
    return () => root.unmount();
  }, [children]);

  return <iframe ref={ref} title={`${width} by ${height}`} width={width} height={height} style={{ border: 0 }} />;
}

const VIEWPORTS = [
  {
    width: 700,
    height: 400,
    modal: (
      <Modal
        defaultOpen
        title="Edit the invoice"
        description="Changes apply to the next payment."
        footer={
          <>
            <Button appearance="outline" variant="neutral">
              Cancel
            </Button>
            <Button>Save</Button>
          </>
        }
      >
        The invoice was sent on Monday.
      </Modal>
    ),
  },
  {
    width: 480,
    height: 400,
    modal: (
      <Modal
        defaultOpen
        role="alertdialog"
        size="sm"
        title="Delete the invoice?"
        description="This cannot be undone."
        footer={<Button variant="danger">Delete</Button>}
      >
        Its payments stay in the history.
      </Modal>
    ),
  },
  {
    width: 700,
    height: 500,
    modal: (
      <Modal defaultOpen title="Terms of use" footer={<Button>Accept</Button>}>
        {Array.from({ length: 12 }, (_, index) => (
          <p key={index}>
            Section {index + 1}. You may use the service for your own needs, and share its results with your team.
          </p>
        ))}
      </Modal>
    ),
  },
  {
    width: 320,
    height: 500,
    modal: (
      <Modal
        defaultOpen
        size="xl"
        title="A long title that wraps next to the close button"
        description="Changes apply to the next payment."
        footer={
          <>
            <Button appearance="outline" variant="neutral">
              Save as a draft
            </Button>
            <Button>Save and send</Button>
          </>
        }
      >
        An identifier such as INV-2026-000000000000000000000042 does not widen the panel.
      </Modal>
    ),
  },
];

/** One modal per viewport: default, alert dialog, long content, and 320px wide. */
export function ModalVariantsHarness() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', width: '1196px', padding: '16px' }}>
      {VIEWPORTS.map(({ modal, ...size }) => (
        <Viewport key={`${size.width} ${size.height}`} {...size}>
          {modal}
        </Viewport>
      ))}
    </div>
  );
}

/** Counts how many times React runs the effect of a component that is mounted once. */
export function StrictEffectHarness() {
  const [runs, setRuns] = useState(0);
  return (
    <div>
      <Strict>
        <EffectProbe onRun={() => setRuns((count) => count + 1)} />
      </Strict>
      <output data-testid="runs">{runs}</output>
    </div>
  );
}

function EffectProbe({ onRun }: { onRun: () => void }) {
  const run = useRef(onRun);
  useEffect(() => run.current(), []);
  return null;
}
