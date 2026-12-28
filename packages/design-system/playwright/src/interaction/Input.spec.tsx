import type { CSSProperties } from 'react';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/experimental-ct-react';

import type { InputProps } from '@grasdouble/lufa_design-system';
import { FormField, Input } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyles, token } from '../support/styles';

const state = (background: string, text: string, border: string) => ({
  'background-color': token(`component-input-background-${background}`),
  color: token(`component-input-text-${text}`),
  border: `${token('component-input-border-width')} solid ${token(`component-input-border-${border}`)}`,
  'border-radius': token('component-input-border-radius'),
});
const DISABLED = {
  ...state('disabled', 'disabled', 'disabled'),
  cursor: token('component-input-state-disabled-cursor'),
};

const STATE_CASES: PropCase<InputProps>[] = [
  {
    id: 'default',
    props: {},
    styles: { ...state('default', 'default', 'default'), 'min-height': token('component-input-height-md') },
  },
  { id: 'error', props: { error: true }, styles: state('error', 'default', 'error') },
  { id: 'disabled', props: { disabled: true }, styles: DISABLED },
  { id: 'disabled with an error', props: { disabled: true, error: true }, styles: DISABLED },
];

test.describe('Input theme customization', () => {
  for (const size of ['sm', 'md', 'lg'] as const) {
    test(`uses the ${size} size tokens without emitting a native size attribute`, async ({ mount }) => {
      const component = await mount(
        <div
          style={{
            [`--lufa-component-input-height-${size}`]: '80px',
            [`--lufa-component-input-padding-${size}-block`]: '5px',
            [`--lufa-component-input-padding-${size}-inline`]: '9px',
            [`--lufa-component-input-font-size-${size}`]: '18px',
          }}
        >
          <Input size={size} aria-label="Sized input" />
        </div>
      );
      const input = component.getByRole('textbox');
      await expect(input).toHaveCSS('min-height', '80px');
      await expect(input).toHaveCSS('padding-top', '5px');
      await expect(input).toHaveCSS('padding-left', '9px');
      await expect(input).toHaveCSS('font-size', '18px');
      await expect(input).not.toHaveAttribute('size');
    });
  }

  test('themes input typography, invalid background, and keyboard focus independently', async ({ mount, page }) => {
    const component = await mount(
      <div
        style={
          {
            '--lufa-component-input-font-family': 'monospace',
            '--lufa-component-input-font-weight': '700',
            '--lufa-component-input-line-height': 'normal',
            '--lufa-component-input-background-error': 'rgb(255, 240, 240)',
            '--lufa-component-input-focus-outline': '2px solid rgb(0, 95, 204)',
            '--lufa-component-input-focus-shadow': 'none',
            '--lufa-component-input-focus-error-shadow': 'none',
            '--lufa-component-input-focus-error-border': 'rgb(185, 28, 28)',
          } as CSSProperties
        }
      >
        <Input error aria-label="Invalid input" />
      </div>
    );
    const input = component.getByRole('textbox');
    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    await expect(input).toHaveCSS('font-family', 'monospace');
    await expect(input).toHaveCSS('font-weight', '700');
    await expect(input).toHaveCSS('line-height', 'normal');
    await expect(input).toHaveCSS('background-color', 'rgb(255, 240, 240)');
    await expect(input).toHaveCSS('outline-color', 'rgb(0, 95, 204)');
    await expect(input).toHaveCSS('outline-style', 'solid');
    await expect(input).toHaveCSS('outline-width', '2px');
    await expect(input).toHaveCSS('box-shadow', 'none');
    await expect(input).toHaveCSS('border-top-color', 'rgb(185, 28, 28)');
  });

  for (const { state, error } of [
    { state: 'valid', error: false },
    { state: 'invalid', error: true },
  ]) {
    test(`keeps a visible focus outline on a ${state} input in forced colors`, async ({ mount, page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const component = await mount(<Input error={error} aria-label="Field" />);
      await expect(component).toHaveCSS('outline-style', 'none');

      await page.keyboard.press('Tab');
      await expect(component).toBeFocused();
      await expect(component).toHaveCSS('outline-style', 'solid');
      await expect(component).toHaveCSS('outline-width', '2px');
      const colors = await component.evaluate((element) => {
        const { outlineColor, backgroundColor } = getComputedStyle(element);
        return { outlineColor, backgroundColor };
      });
      expect(colors.outlineColor).not.toMatch(/, 0\)$/);
      expect(colors.outlineColor).not.toBe(colors.backgroundColor);
    });
  }

  test('keeps the focus outline invisible outside forced colors, where the shadow is the indicator', async ({
    mount,
    page,
  }) => {
    const component = await mount(<Input aria-label="Field" />);
    await page.keyboard.press('Tab');
    await expect(component).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
    await expect(component).not.toHaveCSS('box-shadow', 'none');
  });

  test('themes FormField spacing, label, and feedback without nested Text components', async ({ mount }) => {
    const component = await mount(
      <div
        style={
          {
            '--lufa-component-form-field-gap': '7px',
            '--lufa-component-input-label-font-weight': '700',
            '--lufa-component-input-label-line-height': 'normal',
            '--lufa-component-form-field-feedback-font-size': '11px',
            '--lufa-component-form-field-feedback-line-height': '1.35',
            '--lufa-component-form-field-error-font-weight': '600',
          } as CSSProperties
        }
      >
        <FormField
          label="Latitude"
          description="Decimal degrees"
          errorMessage={<span role="alert">Invalid latitude</span>}
        >
          <Input />
        </FormField>
      </div>
    );
    const input = component.getByRole('textbox', { name: 'Latitude' });
    await expect(input).toHaveAccessibleDescription('Decimal degrees Invalid latitude');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(component.locator('label')).toHaveCSS('font-weight', '700');
    await expect(component.locator('label')).toHaveCSS('line-height', 'normal');
    await expect(component.locator('label').locator('..')).toHaveCSS('row-gap', '7px');
    await expect(component.getByText('Decimal degrees')).toHaveCSS('font-size', '11px');
    await expect(component.getByRole('alert')).toHaveCSS('font-size', '11px');
    await expect(component.getByRole('alert')).toHaveCSS('font-weight', '600');
    await expect(component.getByRole('alert')).toHaveCSS('line-height', '14.85px');
  });
});

test.describe('Input', () => {
  test('should apply its default, error and disabled styles', async ({ mount }) => {
    const component = await mount(
      <div>
        {STATE_CASES.map(({ id, props }) => (
          <Input key={id} aria-label={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, STATE_CASES);
    await expect(component.getByTestId('disabled')).toBeDisabled();
    await expect(component.getByTestId('error')).toHaveAttribute('aria-invalid', 'true');
    await expect(component.getByTestId('default')).not.toHaveAttribute('aria-invalid');
  });

  test('should accept typing and forward native attributes', async ({ mount }) => {
    const component = await mount(<Input placeholder="Enter text" maxLength={5} />);
    await expect(component).toHaveAttribute('placeholder', 'Enter text');
    await component.pressSequentially('Hello World');
    await expect(component).toHaveValue('Hello');
  });

  test('should preserve an explicit aria-describedby value', async ({ mount }) => {
    const component = await mount(<Input aria-describedby="external-help" />);
    await expect(component).toHaveAttribute('aria-describedby', 'external-help');
  });

  test('should compose an accessible label, description, and error message', async ({ mount, page }) => {
    const component = await mount(
      <FormField
        label="Email address"
        description="Use your work email."
        errorMessage="Enter a valid email address."
        required
      >
        <Input />
      </FormField>
    );

    const input = component.getByRole('textbox', { name: 'Email address' });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAttribute('required', '');
    await expect(input).toHaveAccessibleDescription('Use your work email. Enter a valid email address.');
    await expect(component.getByText('Enter a valid email address.')).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['page-has-heading-one', 'landmark-one-main', 'region'])
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should look disabled inside a disabled fieldset', async ({ mount }) => {
    const component = await mount(
      <div>
        <Input disabled aria-label="Reference" />
        <Input aria-label="Enabled" />
        <fieldset disabled>
          <Input aria-label="Inherited" />
          <Input error aria-label="Inherited error" />
        </fieldset>
      </div>
    );
    const readStyles = (name: string) =>
      component.getByRole('textbox', { name, exact: true }).evaluate((element) => {
        const { backgroundColor, color, borderTopColor, cursor } = getComputedStyle(element);
        return { backgroundColor, color, borderTopColor, cursor };
      });
    const reference = await readStyles('Reference');

    await expect(component.getByRole('textbox', { name: 'Inherited', exact: true })).toBeDisabled();
    expect(await readStyles('Enabled')).not.toEqual(reference);
    expect(await readStyles('Inherited')).toEqual(reference);
    expect(await readStyles('Inherited error')).toEqual(reference);
  });

  test('should fill its container as a block when fullWidth', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <Input fullWidth aria-label="Full width" />
      </div>
    );
    const input = component.getByRole('textbox');
    expect((await input.boundingBox())!.width).toBe(400);
    await expect(input).toHaveCSS('display', 'block');
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(
      <div style={{ padding: '32px', backgroundColor: 'var(--lufa-semantic-ui-background-page)', width: '600px' }}>
        <h1
          style={{
            marginBottom: '24px',
            fontSize: '28px',
            fontWeight: 'bold',
            color: 'var(--lufa-semantic-ui-text-primary)',
          }}
        >
          Input Component - All Variants
        </h1>

        {/* Section 1: Default State */}
        <section style={{ marginBottom: '24px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Default
          </h2>
          <Input placeholder="Enter text" />
        </section>

        {/* Section 2: With Value */}
        <section style={{ marginBottom: '24px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            With Value
          </h2>
          <Input value="Hello World" readOnly />
        </section>

        {/* Section 3: Error State */}
        <section style={{ marginBottom: '24px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Error State
          </h2>
          <Input error placeholder="Error input" />
        </section>

        {/* Section 4: Disabled State */}
        <section style={{ marginBottom: '24px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Disabled
          </h2>
          <Input disabled placeholder="Disabled input" />
        </section>

        {/* Section 5: Full Width */}
        <section style={{ marginBottom: '24px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Full Width
          </h2>
          <Input fullWidth placeholder="Full width input" />
        </section>

        {/* Section 6: Sizes */}
        <section>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Sizes
          </h2>
          <div style={{ display: 'grid', gap: 'var(--lufa-semantic-ui-spacing-comfortable)' }}>
            {(['sm', 'md', 'lg'] as const).map((size) => (
              <FormField key={size} label={`Size: ${size}`} description={`Input size ${size}`}>
                <Input size={size} defaultValue="48.85833" />
              </FormField>
            ))}
          </div>
        </section>
      </div>
    );
    await expect(component).toHaveScreenshot('input-all-variants.png');
  });
});

test.describe('Input contrast in the default theme', () => {
  test('should pass axe in every mode inside form fields', async ({ mount, page }) => {
    await mount(
      <div>
        <FormField label="Name" description="As shown on your badge.">
          <Input placeholder="Ada Lovelace" />
        </FormField>
        <FormField label="Email" errorMessage="Enter a valid email address." required>
          <Input defaultValue="ada" />
        </FormField>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show borders and focus rings in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div>
          <Input aria-label="Name" />
          <Input aria-label="Email" error />
        </div>
      );
      for (const name of ['Name', 'Email']) {
        const input = component.getByRole('textbox', { name });
        for (const backdrop of ['own', 'surrounding'] as const) {
          const border = await paintedContrast(input, 'border-top-color', backdrop);
          expect.soft(border, `${name} border against its ${backdrop} backdrop`).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
        await page.keyboard.press('Tab');
        await expect(input).toBeFocused();
        const ring = await paintedContrast(input, 'box-shadow', 'surrounding');
        expect.soft(ring, `${name} focus ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
    });
  });
});
