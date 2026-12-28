import type { CSSProperties, ElementType, ReactElement } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { LinkProps } from '../../content/Link';
import type { VisibleLabel } from '../../interaction/ChoiceControl';
import type { PolymorphicProps, PolymorphicPropsWithRef } from '../../utils/polymorphic';
import { Icon } from '../../content/Icon';
import { Link } from '../../content/Link';
import styles from './Breadcrumb.module.css';

type BreadcrumbItemOwnProps = {
  /** Text of the item, which is also its accessible name. */
  children: VisibleLabel;

  /**
   * Marks the current page. The item is a text, unless it has an `href` or an `as`.
   * @default false
   */
  current?: boolean;

  /** Additional CSS classes, for the list item. */
  className?: string;

  /** Inline styles, for the list item. */
  style?: CSSProperties;

  /** Hides the list item, with its separator. */
  hidden?: boolean;

  /** Not available: use `current`. */
  'aria-current'?: never;
};

/** Props for the `BreadcrumbItem` component, including those of the element selected through `as`. */
export type BreadcrumbItemProps<T extends ElementType = 'a'> = PolymorphicProps<T, BreadcrumbItemOwnProps>;

/**
 * Page of a `Breadcrumb`.
 *
 * `className`, `style`, and `hidden` apply to the list item. The ref and every other prop go to the
 * link, or to the text of the current page.
 *
 * Accessibility contract: a list item with a native link, or the element of `as`, named by its text.
 * `current` sets `aria-current="page"`; without a destination, the item is then a text, out of the tab
 * order. Keyboard: Enter follows the link. A custom component must render a link, and pass its ref and
 * its props to it.
 *
 * @example
 * ```tsx
 * <BreadcrumbItem href="/invoices">Invoices</BreadcrumbItem>
 *
 * <BreadcrumbItem as={RouterLink} to="/invoices">Invoices</BreadcrumbItem>
 *
 * <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
 * ```
 */
export const BreadcrumbItem = forwardRef<HTMLAnchorElement, BreadcrumbItemProps>(
  ({ as, children, current = false, className, style, hidden, ...props }, ref) => {
    const isText = current && !as && props.href === undefined;
    const contentProps = {
      ...props,
      ref,
      'aria-current': current ? ('page' as const) : undefined,
      className: styles.content,
    };

    return (
      <li className={clsx(styles.item, className)} style={style} hidden={hidden}>
        <Icon name="chevron-right" size="xs" className={styles.separator} />
        {isText ? (
          <span {...contentProps}>{children}</span>
        ) : (
          <Link {...(contentProps as LinkProps)} as={as} variant="plain" color={current ? 'secondary' : 'primary'}>
            {children}
          </Link>
        )}
      </li>
    );
  }
  // The event and ref types follow `as`, which the implementation does not know
) as (<T extends ElementType = 'a'>(props: PolymorphicPropsWithRef<T, BreadcrumbItemOwnProps>) => ReactElement) & {
  displayName?: string;
};
BreadcrumbItem.displayName = 'BreadcrumbItem';
