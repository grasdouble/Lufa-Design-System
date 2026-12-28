/**
 * Test harness components for the Button spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef, useState } from 'react';

import { Button } from '@grasdouble/lufa_design-system';

type ButtonState = { disabled?: boolean; loading?: boolean };

/** Mimics a client-side router link: navigates unless the consumer handler prevented it. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'> & { to: string }>(
  ({ to, onClick, children, ...props }, ref) => (
    <a
      ref={ref}
      href={to}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        window.location.hash = 'routed';
      }}
      {...props}
    >
      {children}
    </a>
  )
);
RouterLink.displayName = 'RouterLink';

const CustomButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'>>((props, ref) => (
  <button ref={ref} {...props} />
));
CustomButton.displayName = 'CustomButton';

/** Props a consumer could pass that must not re-enable a disabled button. */
const GUARD_OVERRIDES = {
  'aria-disabled': false,
  tabIndex: 0,
  style: { pointerEvents: 'auto' },
} as const;

/** Button rendered as a native anchor, with an activation counter. */
export function AnchorButtonHarness({ override = false, ...state }: ButtonState & { override?: boolean }) {
  const [activations, setActivations] = useState(0);
  return (
    <div>
      <button type="button">Before</button>
      <Button
        as="a"
        href="#destination"
        onClick={() => setActivations((count) => count + 1)}
        {...state}
        {...(override ? GUARD_OVERRIDES : {})}
      >
        Continue
      </Button>
      <output data-testid="activations">{activations}</output>
    </div>
  );
}

/** Button rendered through a router link component, with an activation counter. */
export function RouterButtonHarness({ override = false, ...state }: ButtonState & { override?: boolean }) {
  const [activations, setActivations] = useState(0);
  return (
    <div>
      <button type="button">Before</button>
      <Button
        as={RouterLink}
        to="#native"
        onClick={() => setActivations((count) => count + 1)}
        onClickCapture={override ? (event) => event.stopPropagation() : undefined}
        {...state}
        {...(override ? GUARD_OVERRIDES : {})}
      >
        Continue
      </Button>
      <output data-testid="activations">{activations}</output>
    </div>
  );
}

/** Button rendered through a custom button component inside a form. */
export function CustomSubmitHarness({ disabled }: { disabled?: boolean }) {
  const [submissions, setSubmissions] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmissions((count) => count + 1);
      }}
    >
      <Button as={CustomButton} type="submit" disabled={disabled}>
        Send
      </Button>
      <output data-testid="submissions">{submissions}</output>
    </form>
  );
}
