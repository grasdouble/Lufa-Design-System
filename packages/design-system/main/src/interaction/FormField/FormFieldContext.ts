'use client';

import { createContext, useContext } from 'react';

export type FormFieldContextValue = {
  inputId: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
  /** Points the field label at a control that sets its own id; returns the cleanup. */
  registerControlId: (id: string) => () => void;
};

export const FormFieldContext = createContext<FormFieldContextValue | null>(null);

export function useFormFieldContext(): FormFieldContextValue | null {
  return useContext(FormFieldContext);
}
