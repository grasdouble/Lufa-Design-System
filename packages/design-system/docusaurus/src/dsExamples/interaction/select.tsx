import React from 'react';

import { FormField, Select } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return (
    <FormField label="Country" required>
      <Select name="country" placeholder="Choose a country">
        <option value="fr">France</option>
        <option value="de">Germany</option>
        <option value="us">United States</option>
      </Select>
    </FormField>
  );
}

export function GroupedDemo() {
  return (
    <FormField label="Office">
      <Select defaultValue="paris">
        <optgroup label="Europe">
          <option value="paris">Paris</option>
          <option value="berlin">Berlin</option>
        </optgroup>
        <optgroup label="Americas">
          <option value="austin">Austin</option>
        </optgroup>
      </Select>
    </FormField>
  );
}

export function ErrorDemo() {
  return (
    <FormField label="Plan" errorMessage="Choose a plan to continue.">
      <Select placeholder="Choose a plan">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </Select>
    </FormField>
  );
}
