import React from 'react';

import { FormField, Textarea } from '@grasdouble/lufa_design-system';

export function LiveDemo() {
  return (
    <FormField label="Message" description="Sent to our support team." required>
      <Textarea name="message" />
    </FormField>
  );
}

export function AutoGrowDemo() {
  return (
    <FormField label="Bio" description="Shown on your profile.">
      <Textarea autoGrow rows={2} />
    </FormField>
  );
}

export function ErrorDemo() {
  return (
    <FormField label="Message" errorMessage="Write at least 20 characters.">
      <Textarea defaultValue="Hi" />
    </FormField>
  );
}

export function DisabledDemo() {
  return (
    <FormField label="Notes">
      <Textarea disabled defaultValue="Locked" />
    </FormField>
  );
}
