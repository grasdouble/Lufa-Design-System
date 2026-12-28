/**
 * Select: placeholder and chevron. Its states and sizes are those of every text-like field, so
 * FormControls.spec.tsx covers them.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import { FormField, Select } from '@grasdouble/lufa_design-system';

import { drawn, SIZES } from '../support/choice';
import { paintedContrast, UI_CONTRAST } from '../support/contrast';
import { expectStyle, token } from '../support/styles';

const COUNTRIES = [
  <option key="fr" value="fr">
    France
  </option>,
  <option key="de" value="de">
    Germany
  </option>,
];

test.describe('Select', () => {
  test('should show a pointer, and never emit its size as a native attribute', async ({ mount }) => {
    const component = await mount(<Select aria-label="Country" size="lg" />);
    await expectStyle(component.getByRole('combobox'), { cursor: token('semantic-interactive-cursor-default') });
    await expect(component.getByRole('combobox')).not.toHaveAttribute('size');
  });

  test('should draw its chevron in the color of its text, also when disabled', async ({ mount }) => {
    const component = await mount(
      <div>
        <Select aria-label="Enabled" />
        <Select aria-label="Disabled" disabled />
        <fieldset disabled>
          <Select aria-label="Inherited" error />
        </fieldset>
      </div>
    );
    const colors = {
      Enabled: token('component-input-text-default'),
      Disabled: token('semantic-ui-text-tertiary'),
      Inherited: token('semantic-ui-text-tertiary'),
    };
    for (const [name, color] of Object.entries(colors)) {
      await expectStyle(drawn(component.getByRole('combobox', { name, exact: true })), { color });
    }
  });

  test('should show its placeholder first, as an empty option', async ({ mount }) => {
    const component = await mount(
      <Select aria-label="Country" placeholder="Choose a country">
        {COUNTRIES}
      </Select>
    );
    await expect(component.getByRole('combobox', { name: 'Country' })).toHaveValue('');
    await expect(component.locator('option')).toHaveText(['Choose a country', 'France', 'Germany']);
  });

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`should keep the chevron at the inline end, clear of the text and of clicks, in ${direction}`, async ({
      mount,
    }) => {
      const component = await mount(
        <div>
          {SIZES.map((size) => (
            <Select key={size} aria-label={size} size={size} dir={direction} style={{ width: '200px' }}>
              <option>A very long option that cannot fit in the control</option>
            </Select>
          ))}
        </div>
      );
      for (const size of SIZES) {
        const measured = await component.getByRole('combobox', { name: size }).evaluate((element) => {
          const box = element.getBoundingClientRect();
          const icon = element.nextElementSibling!.getBoundingClientRect();
          const styles = getComputedStyle(element);
          return {
            gaps: [icon.left - box.left, box.right - icon.right],
            iconWidth: icon.width,
            offCenter: Math.abs(icon.top + icon.height / 2 - (box.top + box.height / 2)),
            startPadding: parseFloat(styles.paddingInlineStart),
            endPadding: parseFloat(styles.paddingInlineEnd),
            hitsSelect: document.elementFromPoint(icon.x + icon.width / 2, icon.y + icon.height / 2) === element,
          };
        });
        const [before, after] = direction === 'ltr' ? measured.gaps : [...measured.gaps].reverse();
        expect(after, `${size} chevron offset`).toBeCloseTo(measured.startPadding, 0);
        expect(before).toBeGreaterThan(after);
        expect(measured.endPadding, `${size} text clearance`).toBeGreaterThan(after + measured.iconWidth);
        expect(measured.offCenter).toBeLessThanOrEqual(1);
        expect(measured.hitsSelect).toBe(true);
      }
    });
  }

  test('should keep its chevron, hidden from assistive technology, in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(
      <div style={{ backgroundColor: 'Canvas' }}>
        <Select aria-label="Country" />
      </div>
    );
    const chevron = drawn(component.getByRole('combobox'));
    await expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(await paintedContrast(chevron, 'color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(
      <div
        style={{
          display: 'grid',
          gap: '24px',
          padding: '32px',
          width: '600px',
          backgroundColor: 'var(--lufa-semantic-ui-background-page)',
        }}
      >
        {SIZES.map((size) => (
          <FormField key={size} label={`Size ${size}`} description="Supporting text">
            <Select size={size}>{COUNTRIES}</Select>
          </FormField>
        ))}
        <FormField label="Placeholder">
          <Select placeholder="Choose a country">{COUNTRIES}</Select>
        </FormField>
        <FormField label="Invalid" errorMessage="Choose a country." required>
          <Select placeholder="Choose a country">{COUNTRIES}</Select>
        </FormField>
        <FormField label="Disabled">
          <Select disabled>{COUNTRIES}</Select>
        </FormField>
        <div dir="rtl">
          <FormField label="Right to left">
            <Select>{COUNTRIES}</Select>
          </FormField>
        </div>
      </div>
    );
    await expect(component).toHaveScreenshot('select-all-variants.png');
  });
});
