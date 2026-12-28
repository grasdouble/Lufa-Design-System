/**
 * Test harness components for the FormField spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { ComponentPropsWithoutRef } from 'react';

import type { FormFieldControlOptions, FormFieldProps } from '@grasdouble/lufa_design-system';
import { FormField, useFormFieldControl } from '@grasdouble/lufa_design-system';

/** Follows the usage documented on `useFormFieldControl`. */
function NativeSelect({ invalid, ...props }: ComponentPropsWithoutRef<'select'> & { invalid?: boolean }) {
  const { controlProps } = useFormFieldControl({ ...props, invalid });
  return (
    <select {...props} {...controlProps}>
      <option value="">Choose</option>
      <option value="fr">France</option>
    </select>
  );
}

/** Native select built on the public hook, inside or outside a FormField. */
export function NativeSelectFieldHarness({
  withField = true,
  selectId,
  control,
  ...field
}: Pick<FormFieldProps, 'description' | 'errorMessage' | 'required'> & {
  withField?: boolean;
  selectId?: string;
  control?: Omit<FormFieldControlOptions, 'id'>;
}) {
  const select = <NativeSelect id={selectId} {...control} />;
  if (!withField) return <div>{select}</div>;
  return (
    <FormField label="Country" {...field}>
      {select}
    </FormField>
  );
}
