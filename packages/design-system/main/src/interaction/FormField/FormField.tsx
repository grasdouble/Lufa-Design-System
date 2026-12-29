'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef, useCallback, useId, useMemo, useState } from 'react';
import { clsx } from 'clsx';

import { Label } from '../Label';
import styles from './FormField.module.css';
import { FormFieldContext } from './FormFieldContext';

/** Props for the accessible `FormField` composition. */
export type FormFieldProps = {
  /** Visible label associated with the nested control. */
  label: ReactNode;
  /** Optional supporting text associated through `aria-describedby`. */
  description?: ReactNode;
  /** Optional validation message associated through `aria-describedby`. */
  errorMessage?: ReactNode;
  /** Stable control identifier; generated when omitted. An `id` set on the control wins. */
  inputId?: string;
  /** Marks the nested control as required. */
  required?: boolean;
  /** The single form control of the field: `Input`, `Textarea`, `Select`, or a control built on `useFormFieldControl`. */
  children: ReactNode;
  /** Additional CSS classes. */
  className?: string;
} & Omit<ComponentPropsWithoutRef<'div'>, 'children'>;

/**
 * Composes a visible label, supporting text, validation message, and form control.
 *
 * Accessibility contract: one field labels exactly one control. `Input`, `Textarea`, `Select`, or
 * any control built on `useFormFieldControl`, receives the generated ID,
 * `aria-invalid` when an error is present, and the description and error as its
 * accessible description. The label follows an `id` set on the control itself once
 * mounted; also pass it as `inputId` when the link must exist in server markup.
 * `Checkbox`, `Switch`, and `RadioGroup` have their own label, description, and error, so they
 * need no field. Group other controls with `fieldset` and `legend` instead of one field.
 * Keyboard interactions remain those of the nested native control; the wrapper
 * introduces no additional role or tab stop. Feedback uses themed component tokens.
 */
export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, description, errorMessage, inputId, required = false, children, className, ...props }, ref) => {
    const generatedId = useId();
    const resolvedInputId = inputId ?? `lufa-field-${generatedId}`;
    const descriptionId = description ? `${resolvedInputId}-description` : undefined;
    const errorId = errorMessage ? `${resolvedInputId}-error` : undefined;
    const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;
    const [controlId, setControlId] = useState<string>();
    const registerControlId = useCallback((id: string) => {
      setControlId(id);
      return () => setControlId((current) => (current === id ? undefined : current));
    }, []);
    const contextValue = useMemo(
      () => ({
        inputId: resolvedInputId,
        describedBy,
        invalid: Boolean(errorMessage),
        required,
        registerControlId,
      }),
      [describedBy, errorMessage, registerControlId, required, resolvedInputId]
    );

    return (
      <FormFieldContext.Provider value={contextValue}>
        <div ref={ref} className={clsx(styles.field, className)} {...props}>
          <Label htmlFor={controlId ?? resolvedInputId}>
            {label}
            {required && <span aria-hidden="true"> *</span>}
          </Label>
          {children}
          {description && (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
          {errorMessage && (
            <p id={errorId} className={styles.error}>
              {errorMessage}
            </p>
          )}
        </div>
      </FormFieldContext.Provider>
    );
  }
);

FormField.displayName = 'FormField';
