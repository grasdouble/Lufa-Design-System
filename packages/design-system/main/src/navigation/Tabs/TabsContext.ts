'use client';

import { createContext, useContext } from 'react';

import type { ComponentSize } from '../../utils/component-values';

type TabsContextValue = {
  /** Value of the selected tab. */
  value: string;
  activation: 'automatic' | 'manual';
  size: ComponentSize;
  /** Asks for another tab. Ignores the selected one. */
  select: (value: string) => void;
  /** Id of the tab or the panel of a value. */
  getId: (part: 'tab' | 'panel', value: string) => string;
};

export const TabsContext = createContext<TabsContextValue | null>(null);

/** The state of the closest `Tabs`, for its part of that name. */
export function useTabs(part: string): TabsContextValue {
  const tabs = useContext(TabsContext);
  if (!tabs) throw new Error(`${part} must be used inside Tabs, which holds the selection.`);
  return tabs;
}
