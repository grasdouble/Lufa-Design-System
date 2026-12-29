'use client';

import type { ComponentPropsWithoutRef, KeyboardEvent, ReactNode } from 'react';
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { clsx } from 'clsx';

import styles from './Tabs.module.css';
import { useTabs } from './TabsContext';

type TabListNameProps =
  | {
      /** Accessible name of the list. Required, unless `aria-labelledby` is set. */
      'aria-label': string;
      /** Not available with `aria-label`. */
      'aria-labelledby'?: never;
    }
  | {
      /** `id` of the element that names the list. Required, unless `aria-label` is set. */
      'aria-labelledby': string;
      /** Not available with `aria-labelledby`. */
      'aria-label'?: never;
    };

/** Props for the `TabList` component, including those of its `div` element. */
export type TabListProps = TabListNameProps & {
  /** `Tab` elements, also in fragments or in components of your own. */
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<'div'>, 'role' | 'children' | 'aria-label' | 'aria-labelledby'>;

/** The tabs of a list that are not hidden in it. The list itself may be in a hidden panel. */
const getTabs = (list: HTMLElement) =>
  [...list.querySelectorAll<HTMLElement>("[role='tab']")].filter((tab) => {
    const hidden = tab.closest('[hidden]');
    return !hidden || !list.contains(hidden);
  });

/** Makes one tab a tab stop: the selected one or, when no tab has the value, the first one. */
function updateTabStop(list: HTMLElement) {
  const tabs = getTabs(list);
  const stop = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0];
  for (const tab of tabs) tab.tabIndex = tab === stop ? 0 : -1;
}

/**
 * Tabs of a `Tabs`, in a row that wraps when there is no room.
 *
 * Accessibility contract: a `tablist` role, named by the required `aria-label` or `aria-labelledby`.
 * Keyboard: Tab enters the list at the selected tab, or at the first one when no tab has the value, and
 * leaves it for the panel. The left and right arrows go to the previous and next tabs in the reading
 * direction, and around the ends. Home and End go to the first and the last ones. With the automatic
 * activation, these keys also select the tab. With the manual one, Enter and Space do. Disabled tabs can
 * receive the focus, but not be selected.
 *
 * @example
 * ```tsx
 * <TabList aria-label="Account">
 *   <Tab value="profile">Profile</Tab>
 *   <Tab value="billing">Billing</Tab>
 * </TabList>
 * ```
 */
export const TabList = forwardRef<HTMLDivElement, TabListProps>(({ className, onKeyDown, ...props }, ref) => {
  const { activation } = useTabs('TabList');
  const listRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => listRef.current!, []);

  // Tabs can come, go or hide in a component of the consumer, without a render of this one.
  useLayoutEffect(() => {
    const list = listRef.current!;
    updateTabStop(list);
    const observer = new MutationObserver(() => updateTabStop(list));
    observer.observe(list, { childList: true, subtree: true, attributeFilter: ['aria-selected', 'hidden'] });
    return () => observer.disconnect();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const list = event.currentTarget;
    const tabs = getTabs(list);
    const index = tabs.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;

    const next = tabs[(index + 1) % tabs.length];
    const previous = tabs.at(index - 1);
    const isRtl = getComputedStyle(list).direction === 'rtl';
    const targets: Partial<Record<string, HTMLElement>> = {
      ArrowRight: isRtl ? previous : next,
      ArrowLeft: isRtl ? next : previous,
      Home: tabs[0],
      End: tabs.at(-1),
    };
    const target = targets[event.key];
    if (!target) return;
    event.preventDefault();
    target.focus();
    // The tab selects itself, unless it is disabled.
    if (activation === 'automatic') target.click();
  };

  return (
    <div {...props} ref={listRef} role="tablist" className={clsx(styles.list, className)} onKeyDown={handleKeyDown} />
  );
});
TabList.displayName = 'TabList';
