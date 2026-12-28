import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import styles from './DropdownMenu.module.css';

/** Props for the `DropdownMenuSeparator` component: those of its `div` element, which is empty. */
export type DropdownMenuSeparatorProps = Omit<ComponentPropsWithoutRef<'div'>, 'role' | 'children'>;

/**
 * Line between two sets of items of a `DropdownMenu`.
 *
 * Accessibility contract: a `separator` role, without a name. The keyboard focus skips it.
 *
 * @example
 * ```tsx
 * <DropdownMenuSeparator />
 * ```
 */
export const DropdownMenuSeparator = forwardRef<HTMLDivElement, DropdownMenuSeparatorProps>(
  ({ className, ...props }, ref) => (
    <div {...props} ref={ref} role="separator" className={clsx(styles.separator, className)} />
  )
);
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';
