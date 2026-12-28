import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/experimental-ct-react';

import { FormField, Input } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode } from '../support/contrast';
import { NativeSelectFieldHarness } from './FormField.harness';

test.describe('useFormFieldControl', () => {
  test('connects a native select to its field', async ({ mount, page }) => {
    const component = await mount(
      <NativeSelectFieldHarness description="Where you live." errorMessage="Choose a country." required />
    );
    const select = component.getByRole('combobox', { name: 'Country', exact: true });

    await expect(select).toHaveAccessibleDescription('Where you live. Choose a country.');
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).toHaveAttribute('required');
    await component.locator('label').click();
    await expect(select).toBeFocused();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['page-has-heading-one', 'landmark-one-main', 'region'])
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('labels a native select that sets its own id', async ({ mount }) => {
    const component = await mount(<NativeSelectFieldHarness selectId="country" />);
    await expect(component.getByRole('combobox', { name: 'Country' })).toHaveAttribute('id', 'country');
  });

  test('keeps explicit control values over the ones of the field', async ({ mount }) => {
    const component = await mount(
      <NativeSelectFieldHarness
        errorMessage="Choose a country."
        required
        control={{ required: false, 'aria-invalid': 'grammar' }}
      />
    );
    const select = component.getByRole('combobox', { name: 'Country' });
    await expect(select).not.toHaveAttribute('required');
    await expect(select).toHaveAttribute('aria-invalid', 'grammar');
  });

  for (const withField of [true, false]) {
    test(`keeps consumer descriptions ${withField ? 'inside' : 'outside'} a field`, async ({ mount }) => {
      const component = await mount(
        <div>
          <NativeSelectFieldHarness withField={withField} control={{ 'aria-describedby': 'extra' }} />
          <p id="extra">Used for shipping.</p>
        </div>
      );
      await expect(component.getByRole('combobox')).toHaveAccessibleDescription('Used for shipping.');
    });
  }

  test('returns the control values unchanged outside a field', async ({ mount }) => {
    const component = await mount(
      <NativeSelectFieldHarness withField={false} selectId="standalone" control={{ invalid: true }} />
    );
    const select = component.getByRole('combobox');
    await expect(select).toHaveAttribute('id', 'standalone');
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).not.toHaveAttribute('aria-describedby');
    await expect(select).not.toHaveAttribute('required');
  });
});

test.describe('FormField', () => {
  test('focuses the control when its label is clicked', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email">
        <Input />
      </FormField>
    );
    await component.getByText('Email').click();
    await expect(component.getByRole('textbox', { name: 'Email' })).toBeFocused();
  });

  test('labels a control that sets its own id', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email">
        <Input id="account-email" />
      </FormField>
    );
    const input = component.getByRole('textbox', { name: 'Email' });
    await expect(input).toHaveAttribute('id', 'account-email');
    await component.getByText('Email').click();
    await expect(input).toBeFocused();
  });

  test('prefers the id of the control over inputId', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email" inputId="from-field">
        <Input id="from-control" />
      </FormField>
    );
    await expect(component.getByRole('textbox', { name: 'Email' })).toHaveAttribute('id', 'from-control');
  });

  test('uses inputId when the control has no id', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email" inputId="from-field">
        <Input />
      </FormField>
    );
    await expect(component.getByRole('textbox', { name: 'Email' })).toHaveAttribute('id', 'from-field');
  });

  test('follows a control id that changes or disappears', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email">
        <Input id="first" />
      </FormField>
    );
    await expect(component.getByRole('textbox', { name: 'Email' })).toHaveAttribute('id', 'first');

    await component.update(
      <FormField label="Email">
        <Input id="second" />
      </FormField>
    );
    await expect(component.getByRole('textbox', { name: 'Email' })).toHaveAttribute('id', 'second');

    await component.update(
      <FormField label="Email">
        <Input />
      </FormField>
    );
    await expect(component.getByRole('textbox', { name: 'Email' })).toBeVisible();
  });

  test('describes the control with description, error, then its own description', async ({ mount }) => {
    const component = await mount(
      <div>
        <FormField label="Email" description="Work address." errorMessage="Required field.">
          <Input aria-describedby="extra" />
        </FormField>
        <p id="extra">Never shared.</p>
      </div>
    );
    await expect(component.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(
      'Work address. Required field. Never shared.'
    );
  });

  test('marks the control invalid only while an error is present', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email" errorMessage="Required field.">
        <Input />
      </FormField>
    );
    const input = component.getByRole('textbox', { name: 'Email' });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveCSS('outline-style', 'solid');

    await component.update(
      <FormField label="Email">
        <Input />
      </FormField>
    );
    await expect(input).not.toHaveAttribute('aria-invalid');
    await expect(input).toHaveCSS('outline-style', 'none');
    await expect(input).toHaveAccessibleDescription('');
  });

  test('makes the control required without adding the marker to its name', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email" required>
        <Input />
      </FormField>
    );
    const input = component.getByRole('textbox', { name: 'Email', exact: true });
    await expect(input).toHaveAttribute('required');
    expect(await input.evaluate((element: HTMLInputElement) => element.validity.valueMissing)).toBe(true);
  });

  test('lets the control opt out of the required state of its field', async ({ mount }) => {
    const component = await mount(
      <FormField label="Email" required>
        <Input required={false} />
      </FormField>
    );
    await expect(component.getByRole('textbox')).not.toHaveAttribute('required');
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <FormField label="Email" description="Work address." errorMessage="Required field." required>
        <Input id="account-email" />
      </FormField>
    );
    await expectAccessibleInEveryMode(page);
  });
});
