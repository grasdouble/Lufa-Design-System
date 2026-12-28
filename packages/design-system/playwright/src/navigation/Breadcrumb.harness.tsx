/**
 * Test harness components for the Breadcrumb spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useRef, useState } from 'react';

import type { BreadcrumbProps } from '@grasdouble/lufa_design-system';
import { Breadcrumb, BreadcrumbItem } from '@grasdouble/lufa_design-system';

import { Hydration, MaybeStrict } from '../support/overlay.harness';
import { RouterLink } from '../support/RouterLink';

/** A native link, a router link, and the current page as text. */
export function BreadcrumbHarness({
  strict = false,
  ...props
}: { strict?: boolean } & Omit<BreadcrumbProps, 'children'>) {
  return (
    <MaybeStrict enabled={strict}>
      <Breadcrumb {...props}>
        <BreadcrumbItem href="#home">Home</BreadcrumbItem>
        <BreadcrumbItem as={RouterLink} to="#invoices">
          Invoices
        </BreadcrumbItem>
        <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
      </Breadcrumb>
    </MaybeStrict>
  );
}

/** The current page as a link, native or from a router. */
export function CurrentLinkHarness() {
  return (
    <div>
      <Breadcrumb aria-label="Native">
        <BreadcrumbItem href="#home">Home</BreadcrumbItem>
        <BreadcrumbItem href="#here" current>
          Here
        </BreadcrumbItem>
      </Breadcrumb>
      <Breadcrumb aria-label="Router">
        <BreadcrumbItem href="#home">Home</BreadcrumbItem>
        <BreadcrumbItem as={RouterLink} to="#here" current>
          Here
        </BreadcrumbItem>
      </Breadcrumb>
    </div>
  );
}

/** Reports the element each ref holds, and where the other props go. */
export function BreadcrumbPropsHarness() {
  const nav = useRef<HTMLElement>(null);
  const native = useRef<HTMLAnchorElement>(null);
  const router = useRef<HTMLAnchorElement>(null);
  const [refs, setRefs] = useState('');
  return (
    <div>
      <Breadcrumb ref={nav} id="trail" data-testid="nav" className="consumer">
        <BreadcrumbItem ref={native} href="#home" data-testid="native" className="first" style={{ order: 2 }}>
          Home
        </BreadcrumbItem>
        <BreadcrumbItem as={RouterLink} ref={router} to="#invoices" data-testid="router">
          Invoices
        </BreadcrumbItem>
        <BreadcrumbItem current data-testid="text">
          Invoice 42
        </BreadcrumbItem>
      </Breadcrumb>
      <button
        type="button"
        onClick={() =>
          setRefs([nav, native, router].map(({ current }) => current?.dataset.testid ?? 'nothing').join(' '))
        }
      >
        Read refs
      </button>
      <output data-testid="refs">{refs}</output>
    </div>
  );
}

/** The second item is hidden. */
export const HiddenItemHarness = () => (
  <Breadcrumb>
    <BreadcrumbItem href="#a">A</BreadcrumbItem>
    <BreadcrumbItem href="#b" hidden>
      B
    </BreadcrumbItem>
    <BreadcrumbItem current>C</BreadcrumbItem>
  </Breadcrumb>
);

/** Both directions, from the page and from the breadcrumb itself. */
export const DirectionsHarness = () => (
  <div>
    <BreadcrumbHarness aria-label="Left to right" />
    <div dir="rtl">
      <BreadcrumbHarness aria-label="Right to left" />
      <BreadcrumbHarness aria-label="Left to right inside" dir="ltr" />
    </div>
    <BreadcrumbHarness aria-label="Own direction" dir="rtl" />
  </div>
);

export const LongLabelHarness = () => (
  <Breadcrumb>
    <BreadcrumbItem href="#a">Home</BreadcrumbItem>
    <BreadcrumbItem href="#b">{'Verylongname'.repeat(8)}</BreadcrumbItem>
    <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
  </Breadcrumb>
);

/** The current page as a text and as a link, on the background of a page. */
export const ContrastHarness = () => (
  <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
    <BreadcrumbHarness />
    <CurrentLinkHarness />
  </div>
);

const HYDRATED = (
  <Breadcrumb>
    <BreadcrumbItem href="/">Home</BreadcrumbItem>
    <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
  </Breadcrumb>
);

export const BreadcrumbHydrationHarness = ({ serverHtml }: { serverHtml: string }) => (
  <Hydration serverHtml={serverHtml}>{HYDRATED}</Hydration>
);

/** Every variant, for the screenshot. */
export function BreadcrumbVariantsHarness() {
  const items = (
    <>
      <BreadcrumbItem href="#home">Home</BreadcrumbItem>
      <BreadcrumbItem href="#invoices">Invoices</BreadcrumbItem>
    </>
  );
  return (
    <div
      style={{
        display: 'grid',
        gap: '24px',
        padding: '32px',
        width: '480px',
        backgroundColor: 'var(--lufa-semantic-ui-background-page)',
      }}
    >
      <Breadcrumb aria-label="Text">
        {items}
        <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
      </Breadcrumb>
      <Breadcrumb aria-label="Link">
        {items}
        <BreadcrumbItem href="#42" current>
          Invoice 42
        </BreadcrumbItem>
      </Breadcrumb>
      <Breadcrumb aria-label="Right to left" dir="rtl">
        {items}
        <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
      </Breadcrumb>
      <Breadcrumb aria-label="Narrow" style={{ width: '200px' }}>
        {items}
        <BreadcrumbItem href="#2026">Invoices of the year 2026, all clients</BreadcrumbItem>
        <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
      </Breadcrumb>
    </div>
  );
}
