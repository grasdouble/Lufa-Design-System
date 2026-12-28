'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { VisibleLabel } from '../../interaction/ChoiceControl';
import styles from './Tabs.module.css';
import { useTabs } from './TabsContext';

type TabOwnProps = {
  /** Value of the tab, unique in its `Tabs`. The `TabPanel` with the same one belongs to it. */
  value: string;

  /** Text of the tab, which is also its accessible name, and the one of its panel. */
  children: VisibleLabel;

  /**
   * Prevents the selection. The tab can still receive the focus.
   * @default false
   */
  disabled?: boolean;

  /** Not available: `Tabs` links the tab to its panel. */
  id?: never;

  /** Not available: a `Tab` is always a `tab`. */
  role?: never;

  /** Not available: the list moves the tab stop. */
  tabIndex?: never;

  /** Not available: a tab does not submit a form. */
  type?: never;

  /** Not available: `Tabs` holds the selection. */
  'aria-selected'?: never;

  /** Not available: `Tabs` links the tab to its panel. */
  'aria-controls'?: never;

  /** Not available: use `disabled`. */
  'aria-disabled'?: never;
};

/** Props for the `Tab` component, including those of its `button` element. */
export type TabProps = TabOwnProps & Omit<ComponentPropsWithoutRef<'button'>, keyof TabOwnProps>;

/**
 * Tab of a `TabList`.
 *
 * `onClick` runs before the selection, also when a key selects the tab. Its `preventDefault()` prevents
 * the selection.
 *
 * Accessibility contract: a `tab` role on a native button, named by its text, with `aria-selected`, and
 * `aria-controls` for its panel. `disabled` sets `aria-disabled`. The keyboard interactions are those of
 * `TabList`. A line marks the selected tab, so color is not the only cue.
 *
 * @example
 * ```tsx
 * <Tab value="billing">Billing</Tab>
 * ```
 */
export const Tab = forwardRef<HTMLButtonElement, TabProps>(
  ({ value, disabled = false, className, onClick, ...props }, ref) => {
    const tabs = useTabs('Tab');
    const isSelected = value === tabs.value;

    return (
      <button
        {...props}
        ref={ref}
        type="button"
        role="tab"
        id={tabs.getId('tab', value)}
        aria-controls={tabs.getId('panel', value)}
        aria-selected={isSelected}
        aria-disabled={disabled || undefined}
        // For the markup of the server. The list then corrects it, when no tab is selected for instance.
        tabIndex={isSelected ? 0 : -1}
        className={clsx(styles.tab, styles[`size-${tabs.size}`], className)}
        onClick={(event) => {
          // Safari 16 does not focus a button on click, and the arrow keys start from the focus.
          event.currentTarget.focus({ preventScroll: true });
          if (disabled) return;
          onClick?.(event);
          if (!event.defaultPrevented) tabs.select(value);
        }}
      />
    );
  }
);
Tab.displayName = 'Tab';
