'use client';

import type { ComponentPropsWithoutRef, ElementType, ReactElement, Ref, RefCallback } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { IconName } from '../../content/Icon';
import type { ComponentSize } from '../../utils/component-values';
import { Button } from '../../interaction/Button';
import { IconButton } from '../../interaction/IconButton';
import { getSlots } from './getSlots';
import styles from './Pagination.module.css';
import { useKeptFocus } from './useKeptFocus';

type PaginationOwnProps = {
  /** Current page, from 1. The parent, or the URL, holds it. */
  page: number;

  /** Number of pages. */
  pageCount: number;

  /**
   * Visual size, as on `Button`.
   * @default 'md'
   */
  size?: ComponentSize;

  /**
   * Accessible name of the navigation. Translate it, and change it when the page has another
   * `Pagination`, for instance above and below a list: two navigations with the same name cannot be
   * told apart.
   * @default 'Pagination'
   */
  'aria-label'?: string;

  /**
   * Accessible name of the step to the previous page.
   * @default 'Previous page'
   */
  previousLabel?: string;

  /**
   * Accessible name of the step to the next page.
   * @default 'Next page'
   */
  nextLabel?: string;

  /**
   * Visible text of a page, for instance with the digits of the language.
   * @default String
   */
  formatPage?: (page: number) => string;

  /**
   * Accessible name of a page. It must contain the visible text, the result of `formatPage`: people who
   * speak to their device say what they see (WCAG 2.5.3).
   * @default (page) => `Page ${formatPage(page)}`
   */
  getPageLabel?: (page: number) => string;

  /** Not available: the pages are the content. */
  children?: never;
};

/** What the component gives to each link itself. */
type PaginationLinkProps<T extends ElementType> = Omit<
  ComponentPropsWithoutRef<T>,
  'children' | 'className' | 'aria-label' | 'aria-current'
> & {
  // Declared, because TypeScript accepts undeclared props in the result of a function.
  /** Not available: `formatPage` gives the text of the links. */
  children?: never;
  /** Not available: the links look like the pages of `onPageChange`. */
  className?: never;
  /** Not available: `getPageLabel` names the links. */
  'aria-label'?: never;
  /** Not available: `page` marks the current link. */
  'aria-current'?: never;
};

type PaginationTargetProps<T extends ElementType> =
  | {
      /** Called with the page the user asks for. The pages are then buttons. */
      onPageChange: (page: number) => void;
      /** Not available with `onPageChange`. */
      getLinkProps?: never;
      /** Not available with `onPageChange`. */
      linkAs?: never;
    }
  | {
      /**
       * Returns the props of the link to a page, such as its `href`. The pages are then links. Their
       * text, name and styles come from the component.
       */
      getLinkProps: (page: number) => PaginationLinkProps<T>;
      /**
       * Component of the links, for instance the one of a router.
       * @default 'a'
       */
      linkAs?: T;
      /** Not available with `getLinkProps`: the page follows the URL. */
      onPageChange?: never;
    };

/** Props for the `Pagination` component, including those of its `nav` element. */
export type PaginationProps<T extends ElementType = 'a'> = PaginationOwnProps &
  PaginationTargetProps<T> &
  Omit<ComponentPropsWithoutRef<'nav'>, keyof PaginationOwnProps>;

/**
 * Pages of a long list: buttons with `onPageChange`, or links with `getLinkProps`.
 *
 * Accessibility contract: a `nav` landmark, named by `aria-label`, with an ordered list of native
 * buttons or links. The current page has `aria-current="page"`. The gaps are hidden from assistive
 * technology. Keyboard: each button or link is a tab stop, with its native keys. At the first and the
 * last page, the step that leads nowhere has `aria-disabled`. As a button, it stays a tab stop. As a
 * link, it has no destination and is not one, but it keeps the focus of the user who has just followed
 * it. For that, a custom component must pass its ref to its link. Consumers can move the focus to the new
 * results in an effect, which then wins. They must give another `aria-label` to a second pagination on the
 * same page. The pages wrap when there is no room.
 *
 * @example
 * ```tsx
 * <Pagination page={page} pageCount={20} onPageChange={setPage} />
 *
 * <Pagination page={page} pageCount={20} getLinkProps={(target) => ({ href: `?page=${target}` })} />
 *
 * <Pagination
 *   page={page}
 *   pageCount={20}
 *   linkAs={RouterLink}
 *   getLinkProps={(target) => ({ to: `?page=${target}` })}
 * />
 * ```
 */
export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  (
    {
      page,
      pageCount,
      onPageChange,
      linkAs = 'a',
      getLinkProps,
      size = 'md',
      'aria-label': ariaLabel = 'Pagination',
      previousLabel = 'Previous page',
      nextLabel = 'Next page',
      formatPage = String,
      getPageLabel = (target) => `Page ${formatPage(target)}`,
      ...props
    },
    ref
  ) => {
    const previousRef = useKeptFocus(page);
    const nextRef = useKeptFocus(page);

    // Without the types of `linkAs`, which the implementation does not know
    const getTargetProps = (target: number): Record<string, unknown> & { as?: ElementType } =>
      getLinkProps
        ? { ...getLinkProps(target), as: linkAs }
        : { onClick: () => target !== page && onPageChange(target) };

    // A custom link would keep its destination, so a native one without any takes its place. It can have
    // the focus, which stays on it when the user has just followed it, but it is not a tab stop.
    const unavailableProps = getLinkProps
      ? { as: 'a' as ElementType, disabled: true, tabIndex: -1 }
      : { 'aria-disabled': true };

    const renderStep = (stepRef: RefCallback<HTMLElement>, icon: IconName, label: string, target: number) => (
      <li>
        <IconButton
          {...(target >= 1 && target <= pageCount ? getTargetProps(target) : unavailableProps)}
          ref={stepRef}
          icon={icon}
          label={label}
          size={size}
          className={styles.step}
        />
      </li>
    );

    return (
      <nav {...props} ref={ref} aria-label={ariaLabel}>
        <ol className={styles.list}>
          {/* The current page may no longer exist, after a filter for instance. */}
          {renderStep(previousRef, 'chevron-left', previousLabel, Math.min(page - 1, pageCount))}
          {getSlots(page, pageCount).map((slot) =>
            typeof slot === 'number' ? (
              <li key={slot}>
                <Button
                  {...getTargetProps(slot)}
                  appearance={slot === page ? 'solid' : 'ghost'}
                  variant={slot === page ? 'primary' : 'neutral'}
                  size={size}
                  aria-label={getPageLabel(slot)}
                  aria-current={slot === page ? 'page' : undefined}
                  className={clsx(styles.page, styles[`size-${size}`])}
                >
                  {formatPage(slot)}
                </Button>
              </li>
            ) : (
              <li key={slot} aria-hidden="true" className={styles.gap}>
                …
              </li>
            )
          )}
          {renderStep(nextRef, 'chevron-right', nextLabel, page + 1)}
        </ol>
      </nav>
    );
  }
) as (<T extends ElementType = 'a'>(
  props: PaginationProps<T> & {
    /** Ref of the `nav` element. */
    ref?: Ref<HTMLElement>;
  }
) => ReactElement) & { displayName?: string };
Pagination.displayName = 'Pagination';
