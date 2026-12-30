import { expect, test } from '@playwright/experimental-ct-react';

import type { AlertProps } from '@grasdouble/lufa_design-system';
import { Alert } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';

const tone = (variant: string) => ({
  'background-color': token(`component-alert-variant-${variant}-background`),
  color: token(`component-alert-variant-${variant}-text`),
});

const CASES: PropCase<AlertProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      ...tone('info'),
      padding: `${token('component-alert-padding-block')} ${token('component-alert-padding-inline')}`,
      'border-radius': token('component-alert-border-radius'),
    },
  },
  ...casesFor<AlertProps>()('variant', { info: 'info', success: 'success', warning: 'warning', error: 'error' }, tone),
];

test.describe('Alert', () => {
  test('applies every variant', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Alert key={id} data-testid={id} {...props}>
            Message
          </Alert>
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  const announcements: { label: string; props: AlertProps; role: string; live: string }[] = [
    { label: 'the default variant', props: {}, role: 'status', live: 'polite' },
    { label: 'success', props: { variant: 'success' }, role: 'status', live: 'polite' },
    { label: 'warning', props: { variant: 'warning' }, role: 'status', live: 'polite' },
    { label: 'error', props: { variant: 'error' }, role: 'alert', live: 'assertive' },
    { label: 'an urgent warning', props: { variant: 'warning', role: 'alert' }, role: 'alert', live: 'assertive' },
    { label: 'a calm error', props: { variant: 'error', role: 'status' }, role: 'status', live: 'polite' },
    { label: 'a silent status', props: { 'aria-live': 'off' }, role: 'status', live: 'off' },
  ];
  for (const { label, props, role, live } of announcements) {
    test(`announces ${label} with role="${role}" and aria-live="${live}"`, async ({ mount }) => {
      const component = await mount(<Alert {...props}>Message</Alert>);
      await expect(component).toHaveAttribute('role', role);
      await expect(component).toHaveAttribute('aria-live', live);
    });
  }

  test('keeps the same live region when its content changes, so the change is announced', async ({ mount }) => {
    const component = await mount(
      <div>
        <Alert>Saving</Alert>
      </div>
    );
    const region = await component.getByRole('status').elementHandle();
    await component.update(
      <div>
        <Alert>Saved</Alert>
      </div>
    );
    await expect(component.getByRole('status')).toHaveText('Saved');
    expect(await region?.evaluate((element) => element.isConnected && element.textContent)).toBe('Saved');
  });

  test('passes axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <div>
        <Alert variant="info">Informational message</Alert>
        <Alert variant="success">Success message</Alert>
        <Alert variant="warning">Warning message</Alert>
        <Alert variant="error">Error message</Alert>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(
      <main>
        <h1>Feedback variants</h1>
        <Alert variant="info">Informational message</Alert>
        <Alert variant="success">Success message</Alert>
        <Alert variant="warning">Warning message</Alert>
        <Alert variant="error">Error message</Alert>
      </main>
    );

    await expect(component).toHaveScreenshot('alert-all-variants.png');
  });
});
