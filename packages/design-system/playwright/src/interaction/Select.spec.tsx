import { expect, test } from '@playwright/experimental-ct-react';

import type { SelectProps } from '@grasdouble/lufa_design-system';
import { FormField, Select } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { drawn, SIZES } from '../support/choice';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { casesFor, expectStyle, expectStyles, token } from '../support/styles';

const COUNTRIES = [
  <option key="fr" value="fr">
    France
  </option>,
  <option key="de" value="de">
    Germany
  </option>,
];

const border = (color: string) =>
  `${token('component-input-border-width')} solid ${token(`component-input-border-${color}`)}`;
const DISABLED = {
  'background-color': token('component-input-background-disabled'),
  color: token('semantic-ui-text-tertiary'),
  border: border('disabled'),
  cursor: token('component-input-state-disabled-cursor'),
  'outline-style': 'none',
  // Browsers fade a disabled select, which would undo the contrast of its text.
  opacity: '1',
};
const CASES: PropCase<SelectProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      'background-color': token('component-input-background-default'),
      color: token('component-input-text-default'),
      border: border('default'),
      'border-radius': token('component-input-border-radius'),
      cursor: token('semantic-interactive-cursor-default'),
      'outline-style': 'none',
    },
  },
  {
    // The second line inside the border is the cue that is not a color.
    id: 'error',
    props: { error: true },
    styles: { border: border('error'), outline: border('error'), 'outline-offset': '-2px' },
  },
  { id: 'disabled', props: { disabled: true }, styles: DISABLED },
  { id: 'disabled with an error', props: { disabled: true, error: true }, styles: DISABLED },
  ...casesFor<SelectProps>()('size', { sm: 'sm', md: 'md', lg: 'lg' }, (size) => ({
    'min-height': token(`component-input-height-${size}`),
    'padding-block': token(`component-input-padding-${size}-block`),
    'padding-left': token(`component-input-padding-${size}-inline`),
    'font-size': token(`component-input-font-size-${size}`),
  })),
];

test.describe('Select', () => {
  test('should apply every prop value, without emitting a native size attribute', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Select key={id} aria-label={id} data-testid={id} {...props}>
            {COUNTRIES}
          </Select>
        ))}
      </div>
    );
    await expectStyles(component, CASES);
    await expect(component.locator('[size]')).toHaveCount(0);
  });

  test('should look disabled inside a disabled fieldset, with its chevron', async ({ mount }) => {
    const component = await mount(
      <fieldset disabled>
        <Select aria-label="Inherited" data-testid="inherited" />
        <Select aria-label="Invalid" data-testid="invalid" error />
      </fieldset>
    );
    for (const id of ['inherited', 'invalid']) {
      await expectStyle(component.getByTestId(id), DISABLED);
      await expectStyle(drawn(component.getByTestId(id)), { color: DISABLED.color });
    }
  });

  test('should change its border on hover', async ({ mount }) => {
    const component = await mount(<Select aria-label="Country">{COUNTRIES}</Select>);
    await component.getByRole('combobox').hover();
    await expectStyle(component.getByRole('combobox'), { border: border('hover') });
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

  test('should keep its chevron, invalid cue and focus outline in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(
      <div style={{ backgroundColor: 'Canvas' }}>
        <Select aria-label="Country" error />
      </div>
    );
    const select = component.getByRole('combobox');
    await expect(drawn(select)).toHaveAttribute('aria-hidden', 'true');
    expect(await paintedContrast(drawn(select), 'color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    await expect(select).toHaveCSS('outline', /solid 1px$/);
    await page.keyboard.press('Tab');
    await expect(select).toHaveCSS('outline', /solid 2px$/);
  });
});

test.describe('Select contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        <FormField label="Country" description="Where you live.">
          <Select>{COUNTRIES}</Select>
        </FormField>
        <FormField label="Region" errorMessage="Choose a region." required>
          <Select placeholder="Choose" />
        </FormField>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show borders, chevron, focus and disabled text in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div>
          <Select aria-label="Valid">{COUNTRIES}</Select>
          <Select aria-label="Invalid" error />
          <Select aria-label="Disabled" disabled>
            {COUNTRIES}
          </Select>
        </div>
      );
      for (const name of ['Valid', 'Invalid']) {
        const select = component.getByRole('combobox', { name, exact: true });
        for (const backdrop of ['own', 'surrounding'] as const) {
          const contrast = await paintedContrast(select, 'border-top-color', backdrop);
          expect.soft(contrast, `${name} border, ${backdrop} backdrop`).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
        await page.keyboard.press('Tab');
        await expect(select).toBeFocused();
        const ring = await paintedContrast(select, 'box-shadow', 'surrounding');
        expect.soft(ring, `${name} focus ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      const disabled = component.getByRole('combobox', { name: 'Disabled' });
      expect.soft(await paintedContrast(disabled, 'color', 'own')).toBeGreaterThanOrEqual(textContrast(mode));
    });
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
