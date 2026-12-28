'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';

import type { VisibleLabel } from '../../interaction/ChoiceControl';
import type { IconName } from '../Icon';
import { Icon } from '../Icon';
import styles from './Table.module.css';

type SortOrder = 'ascending' | 'descending';

/** Props for the `TableSortHeader` component, including those of its `th` element. */
export type TableSortHeaderProps = {
  /** Label of the column. It is also the accessible name of the button. */
  children: VisibleLabel;

  /**
   * Order of the rows by this column. The parent sorts them, usually by one column at a time.
   * @default 'none'
   */
  sort?: 'none' | SortOrder;

  /** Called with the order the user asks for: ascending first, then the opposite of the current one. */
  onSortChange: (sort: SortOrder) => void;

  /** Not available: use `sort`. */
  'aria-sort'?: never;

  /** Not available: the visible label is the name. */
  'aria-label'?: never;
} & Omit<ComponentPropsWithoutRef<'th'>, 'children' | 'aria-sort' | 'aria-label'>;

const SORT_ICONS: Record<NonNullable<TableSortHeaderProps['sort']>, IconName> = {
  none: 'chevrons-up-down',
  ascending: 'chevron-up',
  descending: 'chevron-down',
};

/**
 * Column header of a `Table` that sorts its rows, in the `thead`.
 *
 * The ref and the native props go to the `th`, whose `scope` is `col`.
 *
 * Accessibility contract: a native column header with a native button, named by its visible label. The
 * order is in `aria-sort` on the header, for a sorted column only; the icon, a different one for each
 * order, is hidden from assistive technology. Keyboard: the button is a tab stop, and Enter and Space ask
 * for another order. The focus stays on it, unless the parent mounts the header again. Consumers must
 * sort the rows and pass the new `sort`.
 *
 * @example
 * ```tsx
 * <TableSortHeader
 *   sort={sorted.column === 'date' ? sorted.order : 'none'}
 *   onSortChange={(order) => setSorted({ column: 'date', order })}
 * >
 *   Date
 * </TableSortHeader>
 * ```
 */
export const TableSortHeader = forwardRef<HTMLTableCellElement, TableSortHeaderProps>(
  ({ children, sort = 'none', onSortChange, ...props }, ref) => (
    <th scope="col" {...props} ref={ref} aria-sort={sort === 'none' ? undefined : sort}>
      <button
        type="button"
        className={styles.sort}
        onClick={() => onSortChange(sort === 'ascending' ? 'descending' : 'ascending')}
      >
        {children}
        <Icon name={SORT_ICONS[sort]} size="xs" />
      </button>
    </th>
  )
);
TableSortHeader.displayName = 'TableSortHeader';
