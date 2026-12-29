import { expect, test } from '@playwright/experimental-ct-react';

import type { CheckboxProps } from '@grasdouble/lufa_design-system';
import { Checkbox, FormField } from '@grasdouble/lufa_design-system';

import type { Declarations } from '../support/styles';
import { BOX_SIZES, centerOffset, DISABLED_LABEL, DRAWN, drawn, SIZES } from '../support/choice';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyle, token } from '../support/styles';
import { MixedCheckboxHarness } from './FormControls.harness';

type StateProps = Pick<CheckboxProps, 'defaultChecked' | 'indeterminate' | 'error' | 'disabled'>;
type Mark = 'check' | 'minus' | undefined;

/** Props, the box they draw, and the icon in it. */
const CASES: [name: string, props: StateProps, box: Declarations, mark: Mark][] = [
  ['Off', {}, { ...DRAWN.off, 'border-radius': token('semantic-ui-border-radius-small') }, undefined],
  ['On', { defaultChecked: true }, DRAWN.on, 'check'],
  ['Mixed', { indeterminate: true }, DRAWN.on, 'minus'],
  ['Mixed over on', { indeterminate: true, defaultChecked: true }, DRAWN.on, 'minus'],
  ['Error', { error: true }, DRAWN.offInvalid, undefined],
  ['Error over on', { error: true, defaultChecked: true }, DRAWN.onInvalid, 'check'],
  ['Disabled', { disabled: true }, DRAWN.disabled, undefined],
  ['Disabled over on', { disabled: true, defaultChecked: true, error: true }, DRAWN.disabled, 'check'],
  ['Disabled over mixed', { disabled: true, indeterminate: true }, DRAWN.disabled, 'minus'],
];

test.describe('Checkbox name and description', () => {
  test('should be named by its label, without the required marker', async ({ mount }) => {
    const component = await mount(<Checkbox label="Accept terms" required />);
    await expect(component.getByRole('checkbox')).toHaveAccessibleName('Accept terms');
    await expect(component.getByText('*')).toBeVisible();
  });

  test('should accept aria-label and aria-labelledby without a visible label', async ({ mount }) => {
    const component = await mount(
      <div>
        <Checkbox aria-label="Select row 4" />
        <span id="row-5">Select row 5</span>
        <Checkbox aria-labelledby="row-5" />
      </div>
    );
    await expect(component.getByRole('checkbox').first()).toHaveAccessibleName('Select row 4');
    await expect(component.getByRole('checkbox').last()).toHaveAccessibleName('Select row 5');
    await expect(component.locator('label')).toHaveCount(0);
  });

  test('should be described by its description, error, then the ones of the consumer', async ({ mount }) => {
    const component = await mount(
      <div>
        <Checkbox label="Terms" description="Read them." errorMessage="Accept them." aria-describedby="extra" />
        <p id="extra">Version 2.</p>
      </div>
    );
    await expect(component.getByRole('checkbox')).toHaveAccessibleDescription('Read them. Accept them. Version 2.');
    await expect(component.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  });

  test('should keep its description apart from the one of a surrounding field', async ({ mount }) => {
    const component = await mount(
      <FormField label="Newsletter" description="Field help." errorMessage="Field error.">
        <Checkbox label="Receive weekly email" description="Own help." errorMessage="Own error." />
      </FormField>
    );
    const checkbox = component.getByRole('checkbox');
    await expect(checkbox).toHaveAccessibleName('Newsletter Receive weekly email');
    await expect(checkbox).toHaveAccessibleDescription('Field help. Field error. Own help. Own error.');
    const ids = await component.locator('[id]').evaluateAll((elements) => elements.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

test.describe('Checkbox behaviour', () => {
  test('should toggle from its label, its box and the Space key', async ({ mount, page }) => {
    const component = await mount(<Checkbox label="Remember me" />);
    const checkbox = component.getByRole('checkbox');
    await component.getByText('Remember me').click();
    await expect(checkbox).toBeChecked();
    await checkbox.click();
    await expect(checkbox).not.toBeChecked();
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked();
  });

  test('should end its mixed state when the parent resolves it', async ({ mount }) => {
    const component = await mount(<MixedCheckboxHarness parent="resolve" />);
    const checkbox = component.getByRole('checkbox');
    await expect(checkbox).toBeChecked({ indeterminate: true });
    await checkbox.click();
    await expect(checkbox).toBeChecked({ indeterminate: false });
    await expect(checkbox).toBeChecked();
  });

  for (const parent of ['render', 'ignore'] as const) {
    test(`should stay mixed after a click when the parent keeps the prop (${parent})`, async ({ mount }) => {
      const component = await mount(<MixedCheckboxHarness parent={parent} />);
      const checkbox = component.getByRole('checkbox');
      await checkbox.click();
      if (parent === 'render') await expect(component.getByTestId('renders')).toHaveText('1');
      await expect(checkbox).toBeChecked({ indeterminate: true });
      await expect(checkbox).toHaveJSProperty('checked', false);
    });
  }

  test('should leave the mixed state to the browser without the prop', async ({ mount }) => {
    const component = await mount(<Checkbox label="A" />);
    const checkbox = component.getByRole('checkbox');
    await checkbox.evaluate((element: HTMLInputElement) => {
      element.indeterminate = true;
    });
    await component.update(<Checkbox label="B" />);
    await expect(checkbox).toHaveAccessibleName('B');
    await expect(checkbox).toBeChecked({ indeterminate: true });
  });
});

test.describe('Checkbox appearance', () => {
  test('should draw the box and the mark of every state', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(([name, props]) => (
          <Checkbox key={name} aria-label={name} {...props} />
        ))}
      </div>
    );
    for (const [name, , styles, mark] of CASES) {
      const box = drawn(component.getByRole('checkbox', { name, exact: true }));
      await test.step(name, async () => {
        await expectStyle(box, { ...styles, width: BOX_SIZES.md, height: BOX_SIZES.md });
        const marks = await box
          .locator('svg:visible')
          .evaluateAll((icons) => icons.map((icon) => icon.classList.value));
        expect(marks).toEqual(mark ? [expect.stringContaining(`lucide-${mark}`)] : []);
      });
    }
  });

  test('should look disabled inside a disabled fieldset, with its label', async ({ mount }) => {
    const component = await mount(
      <fieldset disabled>
        <Checkbox label="Inherited" defaultChecked error />
      </fieldset>
    );
    await expectStyle(drawn(component.getByRole('checkbox')), DRAWN.disabled);
    await expectStyle(component.getByText('Inherited'), DISABLED_LABEL);
  });

  test('should highlight its box when the box or the label is hovered', async ({ mount, page }) => {
    const component = await mount(<Checkbox label="Remember me" />);
    const box = drawn(component.getByRole('checkbox'));
    await component.getByRole('checkbox').hover();
    await expectStyle(box, DRAWN.offHover);
    await page.mouse.move(600, 600);
    await expectStyle(box, DRAWN.off);
    await component.getByText('Remember me').hover();
    await expectStyle(box, DRAWN.offHover);
  });

  for (const size of SIZES) {
    test(`should have a 24px target around its box, up to its label, in size ${size}`, async ({ mount }) => {
      const component = await mount(<Checkbox label="Remember me" size={size} />);
      const checkbox = component.getByRole('checkbox');
      const target = (await checkbox.boundingBox())!;
      const label = (await component.getByText('Remember me').boundingBox())!;
      for (const length of [target.width, target.height, label.height]) expect(length).toBeGreaterThanOrEqual(24);
      expect(label.x).toBeCloseTo(target.x + target.width, 0);
      expect(await centerOffset(checkbox)).toBeLessThan(1);
      await expectStyle(drawn(checkbox), { width: BOX_SIZES[size], height: BOX_SIZES[size] });
      await expectStyle(component.getByText('Remember me'), {
        'font-size': token(`component-input-font-size-${size}`),
      });
    });
  }

  test('should keep its target under its box when a parent stretches it', async ({ mount }) => {
    const component = await mount(
      <div style={{ display: 'grid', width: '400px' }}>
        <Checkbox aria-label="Without a label" />
        <Checkbox label="With a label" />
      </div>
    );
    for (const checkbox of await component.getByRole('checkbox').all()) {
      expect(await centerOffset(checkbox)).toBeLessThan(1);
    }
  });

  test('should align its box with the first line of a long label, without overflow at 320px', async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const component = await mount(
      <div>
        <Checkbox label="Short" />
        <Checkbox label={'I accept the general terms and conditions of sale. '.repeat(4)} description="Read them." />
      </div>
    );
    const offsets = await component.getByRole('checkbox').evaluateAll((inputs) =>
      inputs.map((input) => {
        const box = input.nextElementSibling!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(input.parentElement!.querySelector('label')!);
        const firstLine = range.getClientRects()[0];
        return Math.abs(box.top + box.height / 2 - (firstLine.top + firstLine.height / 2));
      })
    );
    for (const offset of offsets) expect(offset).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('should keep its box, mark and focus outline in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(
      <div style={{ backgroundColor: 'Canvas' }}>
        <Checkbox label="A" defaultChecked />
      </div>
    );
    const box = drawn(component.getByRole('checkbox'));
    await page.keyboard.press('Tab');
    await expect(box).toHaveCSS('outline-style', 'solid');
    expect(await paintedContrast(box, 'border-top-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    expect(await paintedContrast(box, 'color', 'own')).toBeGreaterThanOrEqual(UI_CONTRAST);
  });
});

test.describe('Checkbox contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        <Checkbox label="Remember me" description="On this device." />
        <Checkbox label="Terms" errorMessage="Accept the terms." required />
        <Checkbox label="Select all" indeterminate />
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show boxes, marks, focus and disabled labels in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
          <Checkbox label="Off" />
          <Checkbox label="On" defaultChecked />
          <Checkbox label="Mixed" indeterminate />
          <Checkbox label="Invalid" error />
          <Checkbox label="Disabled" description="Supporting text" disabled />
        </div>
      );
      for (const name of ['Off', 'On', 'Mixed', 'Invalid']) {
        const checkbox = component.getByRole('checkbox', { name });
        const box = drawn(checkbox);
        const border = await paintedContrast(box, 'border-top-color', 'surrounding');
        expect.soft(border, `${name} border`).toBeGreaterThanOrEqual(UI_CONTRAST);
        if (name === 'On' || name === 'Mixed') {
          expect.soft(await paintedContrast(box, 'color', 'own'), `${name} mark`).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
        await page.keyboard.press('Tab');
        await expect(checkbox).toBeFocused();
        await expect(box).toHaveCSS('outline-style', 'solid');
        const ring = await paintedContrast(box, 'outline-color', 'surrounding');
        expect.soft(ring, `${name} focus ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      const disabled = await paintedContrast(component.getByText('Disabled'), 'color', 'surrounding');
      expect.soft(disabled, 'disabled label').toBeGreaterThanOrEqual(textContrast(mode));
      const description = await paintedContrast(component.getByText('Supporting text'), 'color', 'surrounding');
      expect.soft(description, 'disabled description, no stronger than its label').toBeLessThanOrEqual(disabled);
      expect.soft(description, 'disabled description').toBeGreaterThanOrEqual(textContrast(mode));
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(
      <div
        style={{
          display: 'grid',
          gap: '16px',
          padding: '32px',
          width: '600px',
          backgroundColor: 'var(--lufa-semantic-ui-background-page)',
        }}
      >
        {SIZES.map((size) => (
          <div key={size} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
            <Checkbox size={size} label={`Off ${size}`} />
            <Checkbox size={size} label={`On ${size}`} defaultChecked />
            <Checkbox size={size} label={`Mixed ${size}`} indeterminate />
          </div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
          <Checkbox disabled label="Disabled off" />
          <Checkbox disabled label="Disabled on" defaultChecked />
          <Checkbox disabled label="Disabled mixed" indeterminate />
        </div>
        <Checkbox label="With a description" description="Supporting text" />
        <Checkbox label="Invalid" errorMessage="Accept the terms to continue." required />
        <Checkbox label="Invalid and checked" error defaultChecked />
        <Checkbox label={'A long label that wraps on several lines. '.repeat(4)} />
        <Checkbox aria-label="Without a visible label" />
        <Checkbox dir="rtl" label="Right to left" defaultChecked />
      </div>
    );
    await expect(component).toHaveScreenshot('checkbox-all-variants.png');
  });
});
