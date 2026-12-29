'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import styles from './Tabs.module.css';
import { useTabs } from './TabsContext';

type TabPanelOwnProps = {
  /** Value of the `Tab` that shows this panel. */
  value: string;

  /** Content of the panel. It stays mounted while another panel is shown. */
  children?: ReactNode;

  /**
   * Tab stop of the panel itself, for the keyboard to reach and scroll a panel without a control. Set
   * `-1` when the panel starts with a control, which is then the next tab stop.
   * @default 0
   */
  tabIndex?: 0 | -1;

  /** Not available: `Tabs` links the panel to its tab. */
  id?: never;

  /** Not available: a `TabPanel` is always a `tabpanel`. */
  role?: never;

  /** Not available: the tab names its panel. */
  'aria-label'?: never;

  /** Not available: the tab names its panel. */
  'aria-labelledby'?: never;
};

/** Props for the `TabPanel` component, including those of its `div` element. */
export type TabPanelProps = TabPanelOwnProps & Omit<ComponentPropsWithoutRef<'div'>, keyof TabPanelOwnProps>;

/**
 * Content of a `Tab`.
 *
 * Accessibility contract: a `tabpanel` role, named by its tab. The panels of the other tabs are mounted
 * but `hidden`, whatever their `display`. Keyboard: the shown panel is a tab stop after its tab. The ARIA
 * pattern asks for it when the panel has no control, or does not start with one, which the component
 * cannot know. Consumers can remove it with `tabIndex={-1}` when the panel starts with a control.
 *
 * @example
 * ```tsx
 * <TabPanel value="billing">Your next invoice is on May 1.</TabPanel>
 *
 * <TabPanel value="search" tabIndex={-1}>
 *   <Input aria-label="Search" />
 * </TabPanel>
 * ```
 */
export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(
  ({ value, tabIndex = 0, hidden, className, ...props }, ref) => {
    const tabs = useTabs('TabPanel');

    return (
      <div
        {...props}
        ref={ref}
        role="tabpanel"
        id={tabs.getId('panel', value)}
        aria-labelledby={tabs.getId('tab', value)}
        tabIndex={tabIndex}
        hidden={value !== tabs.value || hidden}
        className={clsx(styles.panel, className)}
      />
    );
  }
);
TabPanel.displayName = 'TabPanel';
