'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef, useId, useMemo, useState } from 'react';

import type { ComponentSize } from '../../utils/component-values';
import { TabsContext } from './TabsContext';

type TabsOwnProps = {
  /** One `TabList`, and one `TabPanel` for each of its tabs. */
  children: ReactNode;

  /** Called with the value of the tab the user selects. */
  onValueChange?: (value: string) => void;

  /**
   * `automatic` selects a tab when the arrow keys reach it. `manual` waits for Enter or Space: use it
   * when a panel takes time to show, for instance because it loads its content.
   * @default 'automatic'
   */
  activation?: 'automatic' | 'manual';

  /**
   * Visual size of the tabs.
   * @default 'md'
   */
  size?: ComponentSize;
};

type TabsValueProps =
  | {
      /** Value of the selected tab, held by the parent. Pair it with `onValueChange`. */
      value: string;
      /** Not available with `value`. */
      defaultValue?: never;
    }
  | {
      /** Value of the tab selected at first. */
      defaultValue: string;
      /** Not available with `defaultValue`. */
      value?: never;
    };

/** Props for the `Tabs` component, including those of its `div` element. */
export type TabsProps = TabsOwnProps &
  TabsValueProps &
  Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue' | keyof TabsOwnProps>;

/**
 * Panels shown one at a time, chosen with tabs.
 *
 * Every panel stays mounted, so it keeps its state, and its content is in the markup of the server. For
 * pages with their own address, use links in a `nav` instead.
 *
 * Accessibility contract: the ARIA tabs pattern, with the `tablist`, `tab` and `tabpanel` roles on
 * `TabList`, `Tab` and `TabPanel`. This element only holds the selection, and has no role. Keyboard: one
 * tab is a tab stop, and the arrow keys go to the others, as described on `TabList`. Consumers must give
 * each `Tab` a value of its own, and a `TabPanel` with the same one.
 *
 * @example
 * ```tsx
 * <Tabs defaultValue="profile">
 *   <TabList aria-label="Account">
 *     <Tab value="profile">Profile</Tab>
 *     <Tab value="billing">Billing</Tab>
 *   </TabList>
 *   <TabPanel value="profile">…</TabPanel>
 *   <TabPanel value="billing">…</TabPanel>
 * </Tabs>
 * ```
 */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  (
    {
      value: controlledValue,
      defaultValue,
      onValueChange,
      activation = 'automatic',
      size = 'md',
      children,
      ...props
    }: TabsOwnProps & { value?: string; defaultValue?: string },
    ref
  ) => {
    const id = `lufa-tabs-${useId()}`;
    // The types require one of the two values.
    const [ownValue, setOwnValue] = useState(defaultValue!);
    const value = controlledValue ?? ownValue;

    const contextValue = useMemo(
      () => ({
        value,
        activation,
        size,
        select: (next: string) => {
          if (next === value) return;
          setOwnValue(next);
          onValueChange?.(next);
        },
        // Without spaces, which separate the ids in ARIA attributes. Two values never have the same encoding.
        getId: (part: 'tab' | 'panel', of: string) => `${id}-${part}-${encodeURIComponent(of)}`,
      }),
      [value, activation, size, id, onValueChange]
    );

    return (
      <div {...props} ref={ref}>
        <TabsContext.Provider value={contextValue}>{children}</TabsContext.Provider>
      </div>
    );
  }
);
Tabs.displayName = 'Tabs';
