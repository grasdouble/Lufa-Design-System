import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';

/** Mimics a client-side router link: navigates itself, except for a modified click. */
export const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'> & { to: string }>(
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
