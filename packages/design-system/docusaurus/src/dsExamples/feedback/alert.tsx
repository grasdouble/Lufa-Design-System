/**
 * Live examples for Alert component documentation
 * These components are imported and rendered in Alert.mdx
 */

import React from 'react';

import type { AlertVariant } from '@grasdouble/lufa_design-system';
import { Alert } from '@grasdouble/lufa_design-system';

/**
 * Basic demo showing default Alert usage
 */
export function LiveDemo() {
  return <Alert>Your changes are saved automatically.</Alert>;
}

/**
 * All variant demonstrations
 */
export function AllVariants() {
  const variants: { value: AlertVariant; label: string; message: string }[] = [
    { value: 'info', label: 'Info', message: 'A new version is available.' },
    { value: 'success', label: 'Success', message: 'Your profile was updated.' },
    { value: 'warning', label: 'Warning', message: 'Your trial ends in three days.' },
    { value: 'error', label: 'Error', message: 'The payment could not be processed.' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--lufa-semantic-ui-spacing-comfortable)' }}>
      {variants.map(({ value, label, message }) => (
        <Alert key={value} variant={value}>
          <strong>{label}:</strong> {message}
        </Alert>
      ))}
    </div>
  );
}

/**
 * Role and live-region override demonstration
 */
export function WithOverriddenRole() {
  return (
    <Alert variant="info" role="alert">
      Your session expires in 2 minutes.
    </Alert>
  );
}
