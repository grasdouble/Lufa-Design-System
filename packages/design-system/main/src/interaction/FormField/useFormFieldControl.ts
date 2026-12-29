'use client';

import type { AriaAttributes } from 'react';
import { useLayoutEffect } from 'react';

import { useFormFieldContext } from './FormFieldContext';

/** Values a form control already owns, merged with those of its `FormField`. */
export type FormFieldControlOptions = {
  /** Identifier set on the control itself. The field label follows it. */
  id?: string;
  /** Required state of the control. Overrides the field when defined. */
  required?: boolean;
  /** Error state of the control, combined with the error message of the field. */
  invalid?: boolean;
  /** Additional description IDs, listed after the field description and error. */
  'aria-describedby'?: string;
  /** Explicit invalid state. Overrides the value derived from `invalid` and the field. */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
};

/** Attributes to spread on the element that receives user input. */
export type FormFieldControlProps = {
  /** Identifier targeted by the field label. */
  id: string | undefined;
  /** Resolved required state. */
  required: boolean | undefined;
  /** Field description, field error, then the control's own descriptions. */
  'aria-describedby': string | undefined;
  /** Resolved invalid state. */
  'aria-invalid': AriaAttributes['aria-invalid'];
};

/** Return value of `useFormFieldControl`. */
export type UseFormFieldControlReturn = {
  /** Attributes to spread on the native control. */
  controlProps: FormFieldControlProps;
  /** Whether the control should look invalid. */
  invalid: boolean;
};

/**
 * Connects a form control to the surrounding `FormField`.
 *
 * Outside a `FormField` it returns the values of the control unchanged, so the same
 * control works standalone with its own label.
 *
 * Accessibility contract: pass the consumer's `id`, `required`, `aria-describedby`, and
 * `aria-invalid` to the hook, then spread `controlProps` on the focusable native element
 * after any other props. `controlProps` always contains these four attributes, so a value
 * not passed to the hook is lost. One field labels exactly one control; group several with
 * `fieldset` and `legend`. An `id` set on the control is linked to the label once
 * mounted; pass the same value to `FormField` as `inputId` to link it in server markup.
 *
 * @example
 * ```tsx
 * function CountrySelect(props: ComponentPropsWithoutRef<'select'>) {
 *   const { controlProps } = useFormFieldControl(props);
 *   return <select {...props} {...controlProps} />;
 * }
 *
 * <FormField label="Country">
 *   <CountrySelect />
 * </FormField>
 * ```
 */
export function useFormFieldControl(options: FormFieldControlOptions = {}): UseFormFieldControlReturn {
  const { id, required, 'aria-describedby': ariaDescribedBy, 'aria-invalid': ariaInvalid } = options;
  const field = useFormFieldContext();
  const registerControlId = field?.registerControlId;

  useLayoutEffect(() => (id === undefined ? undefined : registerControlId?.(id)), [id, registerControlId]);

  const invalid = options.invalid === true || field?.invalid === true;

  return {
    controlProps: {
      id: id ?? field?.inputId,
      required: required ?? field?.required,
      'aria-describedby': [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined,
      'aria-invalid': ariaInvalid ?? (invalid || undefined),
    },
    invalid,
  };
}
