/**
 * Live examples for FormField component documentation
 * These components are imported and rendered in FormField.mdx
 */

import type { ComponentPropsWithoutRef } from 'react';
import React from 'react';

import { FormField, Input, useFormFieldControl } from '@grasdouble/lufa_design-system';

/**
 * Basic demo: a label, a description, and one control
 */
export function LiveDemo() {
  return (
    <FormField label="Email address" description="We send your receipts to this address.">
      <Input type="email" placeholder="name@example.com" />
    </FormField>
  );
}

/**
 * Required field: the label shows a visible marker and the control is marked required
 */
export function RequiredField() {
  return (
    <FormField label="Full name" required>
      <Input placeholder="Ada Lovelace" />
    </FormField>
  );
}

/**
 * Error state: the message is the accessible description and the control is invalid
 */
export function WithError() {
  return (
    <FormField label="Username" errorMessage="Use 3 to 20 letters or numbers.">
      <Input defaultValue="a!" />
    </FormField>
  );
}

/**
 * Explicit inputId: the label links to the control in server markup
 */
export function WithInputId() {
  return (
    <FormField label="Company" inputId="company-name">
      <Input placeholder="Acme Inc." />
    </FormField>
  );
}

/**
 * Custom control built on useFormFieldControl, following the hook's JSDoc pattern
 */
function CountrySelect(props: ComponentPropsWithoutRef<'select'>) {
  const { controlProps } = useFormFieldControl(props);
  return <select {...props} {...controlProps} />;
}

export function CustomSelect() {
  return (
    <FormField label="Country" description="Used for tax calculation.">
      <CountrySelect defaultValue="fr">
        <option value="fr">France</option>
        <option value="de">Germany</option>
        <option value="us">United States</option>
      </CountrySelect>
    </FormField>
  );
}

/**
 * Group of fields: a fieldset with a legend labels the group, each FormField labels its own control
 */
export function FieldGroup() {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <legend>Contact</legend>
      <FormField label="Email">
        <Input type="email" />
      </FormField>
      <FormField label="Phone">
        <Input type="tel" />
      </FormField>
    </fieldset>
  );
}
