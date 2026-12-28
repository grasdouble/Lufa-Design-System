import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import styles from './Breadcrumb.module.css';

/** Props for the `Breadcrumb` component, including those of its `nav` element. */
export type BreadcrumbProps = {
  /** `BreadcrumbItem` elements, from the top of the site to the current page. */
  children: ReactNode;

  /**
   * Accessible name of the navigation. Translate it, and change it when the page has another
   * `Breadcrumb`: two navigations with the same name cannot be told apart.
   * @default 'Breadcrumb'
   */
  'aria-label'?: string;
} & Omit<ComponentPropsWithoutRef<'nav'>, 'children' | 'aria-label'>;

/**
 * Path from the top of the site to the current page.
 *
 * Accessibility contract: a `nav` landmark, named by `aria-label`, with an ordered list of links. The
 * separators are hidden from assistive technology, and follow the reading direction. Keyboard: Tab
 * goes through the links, and nothing is added to it. Consumers must set `current` on the item of the
 * current page, and must give another `aria-label` to a second breadcrumb on the same page. The items
 * wrap when there is no room.
 *
 * @example
 * ```tsx
 * <Breadcrumb>
 *   <BreadcrumbItem href="/">Home</BreadcrumbItem>
 *   <BreadcrumbItem as={RouterLink} to="/invoices">Invoices</BreadcrumbItem>
 *   <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
 * </Breadcrumb>
 * ```
 */
export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(
  ({ 'aria-label': ariaLabel = 'Breadcrumb', className, children, ...props }, ref) => (
    <nav {...props} ref={ref} aria-label={ariaLabel} className={clsx(styles.breadcrumb, className)}>
      <ol className={styles.list}>{children}</ol>
    </nav>
  )
);
Breadcrumb.displayName = 'Breadcrumb';
