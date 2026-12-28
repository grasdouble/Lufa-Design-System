import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

import type { ColorPair } from '../../utils/contrast.js';
import type { ThemeMode } from '../../utils/parse-css.js';
import { getColorPairsToCheck } from '../../utils/contrast.js';
import { validateA11yContent } from '../a11y.js';

const defaultTheme = readFileSync(
  new URL(import.meta.resolve('@grasdouble/lufa_design-system-tokens/tokens.css')),
  'utf-8'
);

/** Values the default theme shipped with, and the unreadable pair each of them caused. */
const shippedDefects: {
  mode: ThemeMode;
  token: string;
  value: string;
  foreground: string;
  background: string;
}[] = [
  {
    mode: 'high-contrast',
    token: 'core-color-brand-primary-default',
    value: 'hc-blue',
    foreground: 'semantic-interactive-focus-ring',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-brand-primary-default',
    value: 'hc-blue',
    foreground: 'semantic-interactive-link-default',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-brand-primary-default',
    value: 'hc-blue',
    foreground: 'component-button-type-ghost-text-default',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-feedback-info-default',
    value: 'hc-blue',
    foreground: 'component-alert-variant-info-text',
    background: 'component-alert-variant-info-background',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-brand-secondary-default',
    value: 'purple-600',
    foreground: 'semantic-interactive-action-secondary-default',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-feedback-warning-on-background',
    value: 'hc-white',
    foreground: 'component-button-type-solid-variant-warning-text',
    background: 'component-button-type-solid-variant-warning-background-default',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-feedback-success-on-background',
    value: 'hc-white',
    foreground: 'component-button-type-solid-variant-success-text',
    background: 'component-button-type-solid-variant-success-background-default',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-feedback-error-on-background',
    value: 'hc-white',
    foreground: 'component-button-type-solid-variant-destructive-text',
    background: 'component-button-type-solid-variant-destructive-background-default',
  },
  {
    mode: 'high-contrast',
    token: 'core-color-feedback-error-default',
    value: 'hc-red',
    foreground: 'semantic-ui-text-error',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'dark',
    token: 'semantic-interactive-border-default',
    value: 'gray-700',
    foreground: 'component-input-border-default',
    background: 'component-input-background-default',
  },
  {
    mode: 'dark',
    token: 'semantic-interactive-border-default',
    value: 'gray-700',
    foreground: 'semantic-interactive-border-default',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'dark',
    token: 'core-color-neutral-text-tertiary',
    value: 'gray-500',
    foreground: 'component-input-text-placeholder',
    background: 'component-input-background-default',
  },
  {
    mode: 'dark',
    token: 'core-color-neutral-text-tertiary',
    value: 'gray-500',
    foreground: 'semantic-ui-text-tertiary',
    background: 'semantic-ui-background-page',
  },
  {
    mode: 'dark',
    token: 'core-color-brand-primary-active',
    value: 'blue-600',
    foreground: 'component-button-type-solid-variant-primary-text',
    background: 'component-button-type-solid-variant-primary-background-active',
  },
  {
    mode: 'dark',
    token: 'core-color-feedback-error-default',
    value: 'red-400',
    foreground: 'component-alert-variant-error-text',
    background: 'component-alert-variant-error-background',
  },
  {
    mode: 'light',
    token: 'core-color-neutral-text-tertiary',
    value: 'gray-500',
    foreground: 'component-input-text-placeholder',
    background: 'component-input-background-default',
  },
];

describe('Default theme contrast', () => {
  let pairs: ColorPair[];

  beforeAll(async () => {
    pairs = await getColorPairsToCheck();
  });

  // The selected overlay is translucent, so its contrast depends on the surface below it.
  const unresolvable = ['--lufa-semantic-interactive-selected-text'];

  it.each(['light', 'dark', 'high-contrast'] as const)('has no violation and no unexpected skip in %s mode', (mode) => {
    const result = validateA11yContent(defaultTheme, new Map(), pairs).modes.find((entry) => entry.mode === mode);

    expect(result?.violations).toEqual([]);
    expect(result?.skippedChecks.map(({ foreground }) => foreground)).toEqual(unresolvable);
    expect(result?.totalChecks).toBeGreaterThan(0);
    expect(result?.faintDisabledText).toEqual([]);
  });

  it.each(shippedDefects)(
    'reports $foreground on $background when $token goes back to $value in $mode mode',
    ({ mode, token, value, foreground, background }) => {
      const regressed = `${defaultTheme}
        [data-theme][data-mode='${mode}'] { --lufa-${token}: var(--lufa-primitive-color-${value}); }`;

      const result = validateA11yContent(regressed, new Map(), pairs).modes.find((entry) => entry.mode === mode);

      expect(result?.violations).toContainEqual(
        expect.objectContaining({ foreground: `--lufa-${foreground}`, background: `--lufa-${background}` })
      );
    }
  );
});
