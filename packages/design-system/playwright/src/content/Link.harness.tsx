/**
 * Test harness components for the Link spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';

import { Link } from '@grasdouble/lufa_design-system';

/** Mimics a router link that builds its own href from `to`. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'> & { to: string }>(
  ({ to, children, ...props }, ref) => (
    <a ref={ref} href={to} {...props}>
      {children}
    </a>
  )
);
RouterLink.displayName = 'RouterLink';

/** Link rendered through a router component. */
export function RouterLinkHarness(props: { target?: '_self' | '_blank'; rel?: string; href?: string }) {
  return (
    <Link as={RouterLink} to="#about" {...props}>
      About
    </Link>
  );
}
