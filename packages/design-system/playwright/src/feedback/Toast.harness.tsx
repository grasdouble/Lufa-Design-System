/**
 * Test harness components for the Toast spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import type { ToasterProps, ToastOptions } from '@grasdouble/lufa_design-system';
import { Button, createToastStore, Modal, Text, Toaster } from '@grasdouble/lufa_design-system';

import { Strict } from '../support/Strict';

/** A toast the spec can send to the page: its action is only a name, listed in `ACTIONS`. */
export type SerializableToast = Pick<ToastOptions, 'id' | 'title' | 'description' | 'variant' | 'duration'> & {
  action?: ActionName;
};
type ActionName = keyof typeof ACTIONS;
type StoreName = keyof typeof stores;

/** What the spec reads and calls from outside React, as any module of an app can. */
declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- only an interface can be extended
  interface Window {
    toastHarness: {
      show: (toast: SerializableToast, store?: StoreName) => string;
      dismiss: (id?: string, store?: StoreName) => void;
      count: (store?: StoreName) => number;
      openModal: () => void;
      /** Each action, with the number of toasts of its store at that time. */
      log: string[];
      /** Filled by the spec with what enters the live regions. */
      messages: string[];
    };
  }
}

const stores = { first: createToastStore(), second: createToastStore() };

const ACTIONS = {
  Undo: () => undefined,
  'View details': () => window.toastHarness.openModal(),
  Rename: () => document.querySelector<HTMLInputElement>('[aria-label="Name"]')!.focus(),
  Retry: () => window.toastHarness.show({ id: 'upload', title: 'Uploading' }),
};

window.toastHarness = {
  show: ({ action, duration, ...toast }, store = 'first') =>
    stores[store].show(
      action
        ? {
            ...toast,
            action: {
              label: action,
              onAction: () => {
                window.toastHarness.log.push(`${action}:${stores[store].getSnapshot().length}`);
                ACTIONS[action]();
              },
            },
          }
        : { ...toast, duration }
    ),
  dismiss: (id, store = 'first') => stores[store].dismiss(id),
  count: (store = 'first') => stores[store].getSnapshot().length,
  openModal: () => undefined,
  log: [],
  messages: [],
};

type HarnessProps = Omit<ToasterProps, 'store' | 'duration'> & {
  duration?: number | 'never';
  strict?: boolean;
  /** Renders the toaster before the page instead of after it, which changes the order of the effects. */
  toasterFirst?: boolean;
};

/** A page with a field and two modals, one inside the other. The spec opens the outer one with a button or an action. */
const Page = ({ children }: { children?: ReactNode }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    window.toastHarness.openModal = () => setOpen(true);
  }, []);
  return (
    <div>
      <button type="button">Before</button>
      <input aria-label="Name" />
      <Modal
        trigger={<Button>Open</Button>}
        open={open}
        onOpenChange={setOpen}
        title="Outer"
        footer={
          <Button
            onClick={() => {
              setOpen(false);
              stores.first.show({ title: 'Invoice deleted' });
            }}
          >
            Delete
          </Button>
        }
      >
        <Modal trigger={<Button>Open inner</Button>} title="Inner" size="sm">
          Inner content
        </Modal>
      </Modal>
      {children}
    </div>
  );
};

/** The usual setup: one toaster at the root of the app. */
export function ToasterHarness({ duration, strict = false, toasterFirst = false, ...props }: HarnessProps) {
  const toaster = <Toaster store={stores.first} duration={duration === 'never' ? Infinity : duration} {...props} />;
  const app = (
    <div>
      {toasterFirst && toaster}
      <Page />
      {!toasterFirst && toaster}
    </div>
  );
  return strict ? <Strict>{app}</Strict> : app;
}

/** Shows toasts before their toaster is mounted, and can unmount it. */
export function LateToasterHarness() {
  const [mounted, setMounted] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setMounted((current) => !current)}>
        Toggle
      </button>
      {mounted && <Toaster store={stores.first} />}
    </div>
  );
}

/** Renders its parent again on demand, which must not restart anything. */
export function RenderingToasterHarness() {
  const [renders, setRenders] = useState(0);
  return (
    <div data-renders={renders}>
      <button type="button" onClick={() => setRenders((count) => count + 1)}>
        Render
      </button>
      <Toaster store={stores.first} />
    </div>
  );
}

/** Two stores, each with its toaster. */
export function TwoStoresHarness() {
  return (
    <div>
      <Page />
      <Toaster store={stores.first} label="Messages" />
      <Toaster store={stores.second} label="Uploads" />
    </div>
  );
}

/** The toaster and the page, with its modals, are in two React roots. */
export function TwoRootsHarness() {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = createRoot(hostRef.current!);
    root.render(<Toaster store={stores.first} />);
    return () => root.unmount();
  }, []);
  return (
    <div>
      <Page />
      <div ref={hostRef} data-testid="other-root" />
    </div>
  );
}

/** Text styles, theme and direction of the place that holds the toaster. */
export function StyledPlaceHarness({ dir, themed = false }: { dir?: 'ltr' | 'rtl'; themed?: boolean }) {
  return (
    <div
      dir={dir}
      data-testid="place"
      {...(themed && { 'data-theme': '', 'data-mode': 'high-contrast' })}
      style={{
        cursor: 'pointer',
        fontFamily: 'cursive',
        fontSize: '40px',
        fontWeight: 900,
        lineHeight: 3,
        letterSpacing: '9px',
        textAlign: 'center',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
      }}
    >
      <Toaster store={stores.first} />
    </div>
  );
}

/** A page whose content is above everything that does not use the toast z-index, inside a scrolled box. */
export function CoveredPageHarness() {
  return (
    <div style={{ height: '100px', overflow: 'auto' }}>
      <div style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'white' }}>Cover</div>
      <Toaster store={stores.first} />
    </div>
  );
}

/** Hydrates server markup in its own root, with a toast already in the store, and reports what React had to repair. */
export function ToasterHydrationHarness({ serverHtml }: { serverHtml: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const host = hostRef.current!;
    host.innerHTML = serverHtml;
    stores.first.show({ title: 'Shown before hydration' });
    const root = hydrateRoot(
      host,
      <div>
        <Toaster store={stores.first} />
      </div>,
      {
        onRecoverableError: (error) =>
          setErrors((current) => [...current, error instanceof Error ? error.message : String(error)]),
      }
    );
    return () => {
      root.unmount();
      stores.first.dismiss();
    };
  }, [serverHtml]);

  return (
    <div>
      <div ref={hostRef} />
      <output data-testid="hydration-errors">{errors.length === 0 ? 'none' : errors.join(' | ')}</output>
    </div>
  );
}

const noAction = () => undefined;

/** Every variant, with actions, long text and two stores, over the text of a page. */
const VARIANTS: ToastOptions[][] = [
  [
    {
      title: 'A long title that wraps next to the dismiss button',
      description: 'An identifier such as INV-2026-000000000000000000000042 does not widen the toast.',
      variant: 'warning',
      action: { label: 'Send the invoice again to every customer of the list', onAction: noAction },
    },
    { title: 'Changes saved', description: 'In your drafts.', variant: 'success' },
    { title: 'New version available' },
  ],
  [{ title: 'Not sent', variant: 'error', action: { label: 'Retry', onAction: noAction } }],
];

export function ToastVariantsHarness() {
  const [filledStores] = useState(() =>
    VARIANTS.map((toasts) => {
      const store = createToastStore();
      toasts.forEach(store.show);
      return store;
    })
  );
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
      <Text>{'Text of the page, under the toasts. '.repeat(20)}</Text>
      {filledStores.map((store, index) => (
        <Toaster key={index} store={store} label={`Notifications ${index + 1}`} />
      ))}
    </div>
  );
}
