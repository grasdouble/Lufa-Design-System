import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef } from 'react';

import styles from './DropdownMenu.module.css';

/** Props for the `DropdownMenuGroup` component, including those of its `div` element. */
export type DropdownMenuGroupProps = {
  /** Title of the group, which is also its accessible name. */
  label: string;

  /** `DropdownMenuItem` elements. */
  children?: ReactNode;

  /** Not available: use `label`. */
  'aria-label'?: never;

  /** Not available: use `label`. */
  'aria-labelledby'?: never;
} & Omit<ComponentPropsWithoutRef<'div'>, 'role' | 'children' | 'aria-label' | 'aria-labelledby'>;

/**
 * Items of a `DropdownMenu` that belong together, under a title.
 *
 * Accessibility contract: a `group` role, named by `label` through `aria-label`. The visible title is
 * hidden from assistive technology, because a menu only holds items and groups. The keyboard goes
 * from item to item as if there were no group.
 *
 * @example
 * ```tsx
 * <DropdownMenuGroup label="Export">
 *   <DropdownMenuItem onSelect={exportPdf}>PDF</DropdownMenuItem>
 * </DropdownMenuGroup>
 * ```
 */
export const DropdownMenuGroup = forwardRef<HTMLDivElement, DropdownMenuGroupProps>(
  ({ label, children, ...props }, ref) => (
    <div {...props} ref={ref} role="group" aria-label={label}>
      <div aria-hidden="true" className={styles.heading}>
        {label}
      </div>
      {children}
    </div>
  )
);
DropdownMenuGroup.displayName = 'DropdownMenuGroup';
