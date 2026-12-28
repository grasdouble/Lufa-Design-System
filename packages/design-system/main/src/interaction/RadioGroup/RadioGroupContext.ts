'use client';

import { createContext } from 'react';

import type { ComponentSize } from '../../utils/component-values';

export type RadioGroupContextValue = {
  name: string;
  /** Selected value of a controlled group; undefined when the browser owns the selection. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size: ComponentSize;
  invalid: boolean;
  required?: boolean;
};

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);
