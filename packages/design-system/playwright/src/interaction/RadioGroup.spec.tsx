import { expect, test } from '@playwright/experimental-ct-react';

import { Radio, RadioGroup } from '@grasdouble/lufa_design-system';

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
import { RadioGroupInFieldHarness } from './FormControls.harness';

const OPTIONS = [
  <Radio key="standard" value="standard" label="Standard" description="3 to 5 days" />,
  <Radio key="express" value="express" label="Express" />,
  <Radio key="pickup" value="pickup" label="Pickup" />,
];

test.describe('RadioGroup semantics', () => {
  test('should be a radiogroup fieldset named by its legend', async ({ mount }) => {
    const component = await mount(
      <RadioGroup label="Delivery" required>
        {OPTIONS}
      </RadioGroup>
    );
    await expect(component).toHaveRole('radiogroup');
    await expect(component).toHaveAccessibleName('Delivery');
    await expect(component).toHaveAttribute('aria-required', 'true');
    expect(await component.evaluate((element) => element.tagName)).toBe('FIELDSET');
    await expect(component.getByRole('radio')).toHaveCount(3);
  });

  test('should link its description and error to the group, not to each radio', async ({ mount }) => {
    const component = await mount(
      <div>
        <RadioGroup label="Delivery" description="In Europe." errorMessage="Choose one." aria-describedby="extra">
          {OPTIONS}
        </RadioGroup>
        <p id="extra">Free over 50.</p>
      </div>
    );
    const group = component.getByRole('radiogroup');
    await expect(group).toHaveAccessibleDescription('In Europe. Choose one. Free over 50.');
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(component.getByRole('radio', { name: 'Standard' })).toHaveAccessibleDescription('3 to 5 days');
    await expect(component.getByRole('radio', { name: 'Express' })).toHaveAccessibleDescription('');
    await expect(component.getByRole('radio', { name: 'Express' })).not.toHaveAttribute('aria-invalid');
  });

  test('should keep ids unique and take the field error inside a FormField', async ({ mount }) => {
    const component = await mount(<RadioGroupInFieldHarness />);
    const ids = await component.locator('[id]').evaluateAll((elements) => elements.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
    const group = component.getByRole('radiogroup', { name: 'Delivery' });
    await expect(group).toHaveAccessibleDescription('Field help. Field error.');
    await expect(group).toHaveAttribute('aria-required', 'true');
    await expect(component.getByRole('radio', { name: 'Express', exact: true })).toBeVisible();
  });

  test('should reject a radio outside a group', async ({ mount, page }) => {
    const errors: string[] = [];
    page.on('pageerror', ({ message }) => errors.push(message));
    await mount(<Radio value="a" label="Alone" />);
    await expect.poll(() => errors).toEqual([expect.stringContaining('Radio must be used inside a RadioGroup')]);
    await expect(page.locator('input')).toHaveCount(0);
  });
});

test.describe('RadioGroup behaviour', () => {
  test('should be one tab stop, moved and selected with the arrow keys', async ({ mount, page }) => {
    const component = await mount(
      <div>
        <RadioGroup label="Delivery" defaultValue="express">
          {OPTIONS}
        </RadioGroup>
        <button type="button">After</button>
      </div>
    );
    await page.keyboard.press('Tab');
    await expect(component.getByRole('radio', { name: 'Express' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(component.getByRole('radio', { name: 'Pickup' })).toBeFocused();
    await expect(component.getByRole('radio', { name: 'Pickup' })).toBeChecked();
    await expect(component.getByRole('radio', { name: 'Express' })).not.toBeChecked();
    await page.keyboard.press('Tab');
    await expect(component.getByRole('button', { name: 'After' })).toBeFocused();
  });

  test('should keep groups without a name independent', async ({ mount }) => {
    const component = await mount(
      <div>
        <RadioGroup label="First" defaultValue="express">
          {OPTIONS}
        </RadioGroup>
        <RadioGroup label="Second">{OPTIONS}</RadioGroup>
      </div>
    );
    await component.getByRole('radiogroup', { name: 'Second' }).getByRole('radio', { name: 'Pickup' }).click();
    await expect(
      component.getByRole('radiogroup', { name: 'First' }).getByRole('radio', { name: 'Express' })
    ).toBeChecked();
  });

  test('should disable every radio with the group, or one alone', async ({ mount }) => {
    const component = await mount(
      <div>
        <RadioGroup label="All" disabled>
          {OPTIONS}
        </RadioGroup>
        <RadioGroup label="One">
          <Radio value="a" label="A" disabled />
          <Radio value="b" label="B" />
        </RadioGroup>
      </div>
    );
    for (const radio of await component.getByRole('radiogroup', { name: 'All' }).getByRole('radio').all()) {
      await expect(radio).toBeDisabled();
    }
    await expect(component.getByRole('radio', { name: 'A', exact: true })).toBeDisabled();
    await expect(component.getByRole('radio', { name: 'B', exact: true })).toBeEnabled();
  });
});

test.describe('RadioGroup layout', () => {
  test('should remove the browser box of the fieldset', async ({ mount }) => {
    const component = await mount(<RadioGroup label="Delivery">{OPTIONS}</RadioGroup>);
    await expectStyle(component, { 'border-width': '0px', padding: '0px', margin: '0px', 'min-width': '0px' });
  });

  test('should draw the circle and the dot of every state', async ({ mount }) => {
    const component = await mount(
      <div>
        <RadioGroup label="Valid" defaultValue="on">
          <Radio value="on" label="On" />
          <Radio value="off" label="Off" />
        </RadioGroup>
        <RadioGroup label="Invalid" error defaultValue="on">
          <Radio value="on" label="On error" />
          <Radio value="off" label="Off error" />
        </RadioGroup>
        <RadioGroup label="Disabled" disabled error defaultValue="on">
          <Radio value="on" label="On disabled" />
          <Radio value="off" label="Off disabled" />
        </RadioGroup>
      </div>
    );
    const states = {
      On: DRAWN.on,
      Off: DRAWN.off,
      'On error': DRAWN.onInvalid,
      'Off error': DRAWN.offInvalid,
      'On disabled': DRAWN.disabled,
      'Off disabled': DRAWN.disabled,
    };
    for (const [name, styles] of Object.entries(states)) {
      const circle = drawn(component.getByRole('radio', { name, exact: true }));
      await test.step(name, async () => {
        await expectStyle(circle, { ...styles, 'border-radius': token('semantic-ui-border-radius-full') });
        // The dot is painted with the text color of the circle.
        const dot = await circle.evaluate((element) => {
          const { content, backgroundColor, width, height } = getComputedStyle(element, '::before');
          return content === 'none'
            ? undefined
            : [backgroundColor === getComputedStyle(element).color, width === height && parseFloat(width) > 0];
        });
        expect(dot).toEqual(name.startsWith('On') ? [true, true] : undefined);
      });
    }
    await expectStyle(component.getByText('On disabled'), DISABLED_LABEL);
  });

  test('should stack its options, or wrap them in a row without overflow at 320px', async ({ mount, page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const component = await mount(
      <div>
        <RadioGroup label="Vertical">{OPTIONS}</RadioGroup>
        <RadioGroup label="Horizontal" orientation="horizontal">
          {OPTIONS}
        </RadioGroup>
      </div>
    );
    const boxes = async (group: string) => {
      const radios = await component.getByRole('radiogroup', { name: group }).getByRole('radio').all();
      return Promise.all(radios.map(async (radio) => (await radio.boundingBox())!));
    };
    const vertical = await boxes('Vertical');
    expect(new Set(vertical.map(({ x }) => x)).size).toBe(1);
    const horizontal = await boxes('Horizontal');
    expect(horizontal[1].y).toBe(horizontal[0].y);
    expect(horizontal[1].x).toBeGreaterThan(horizontal[0].x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  for (const size of SIZES) {
    test(`should give each radio a 24px target in size ${size}, unless it has its own size`, async ({ mount }) => {
      const component = await mount(
        <RadioGroup label="Delivery" size={size}>
          {OPTIONS}
          <Radio value="own" label="Own" size="lg" />
        </RadioGroup>
      );
      for (const radio of await component.getByRole('radio').all()) {
        const { width, height } = (await radio.boundingBox())!;
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
        expect(await centerOffset(radio)).toBeLessThan(1);
      }
      await expectStyle(drawn(component.getByRole('radio').first()), { width: BOX_SIZES[size] });
      await expectStyle(drawn(component.getByRole('radio', { name: 'Own' })), { width: BOX_SIZES.lg });
    });
  }

  test('should keep the dot visible in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(
      <RadioGroup label="Delivery" defaultValue="standard">
        {OPTIONS}
      </RadioGroup>
    );
    const colors = await drawn(component.getByRole('radio').first()).evaluate((element) => [
      getComputedStyle(element).backgroundColor,
      getComputedStyle(element, '::before').backgroundColor,
    ]);
    expect(colors[0]).not.toBe(colors[1]);
  });
});

test.describe('RadioGroup contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        <RadioGroup label="Delivery" description="In Europe." defaultValue="standard">
          {OPTIONS}
        </RadioGroup>
        <RadioGroup label="Plan" errorMessage="Choose a plan." required>
          <Radio value="free" label="Free" />
        </RadioGroup>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show circles, dots, focus and disabled labels in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
          <RadioGroup label="Valid" defaultValue="on">
            <Radio value="on" label="On" />
            <Radio value="off" label="Off" />
            <Radio value="disabled" label="Disabled" disabled />
          </RadioGroup>
          <RadioGroup label="Group error" error>
            <Radio value="invalid" label="Invalid" />
          </RadioGroup>
        </div>
      );
      const circle = (name: string) => drawn(component.getByRole('radio', { name, exact: true }));
      for (const name of ['On', 'Off', 'Invalid']) {
        const border = await paintedContrast(circle(name), 'border-top-color', 'surrounding');
        expect.soft(border, `${name} border`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      // The dot is painted with the text color of the circle.
      expect.soft(await paintedContrast(circle('On'), 'color', 'own'), 'dot').toBeGreaterThanOrEqual(UI_CONTRAST);
      await page.keyboard.press('Tab');
      const ring = await paintedContrast(circle('On'), 'outline-color', 'surrounding');
      expect.soft(ring, 'focus ring').toBeGreaterThanOrEqual(UI_CONTRAST);
      const disabled = await paintedContrast(component.getByText('Disabled'), 'color', 'surrounding');
      expect.soft(disabled, 'disabled label').toBeGreaterThanOrEqual(textContrast(mode));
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
          <RadioGroup key={size} label={`Size ${size}`} size={size} defaultValue="standard" orientation="horizontal">
            {OPTIONS}
          </RadioGroup>
        ))}
        <RadioGroup label="Vertical" description="Supporting text" defaultValue="express">
          {OPTIONS}
        </RadioGroup>
        <RadioGroup label="Invalid" description="Supporting text" errorMessage="Choose one." required>
          {OPTIONS}
        </RadioGroup>
        <RadioGroup label="Disabled" disabled defaultValue="standard">
          {OPTIONS}
        </RadioGroup>
        <RadioGroup label="Right to left" dir="rtl" defaultValue="first">
          <Radio value="first" label="First" description="Supporting text" />
          <Radio value="second" label="Second" />
        </RadioGroup>
      </div>
    );
    await expect(component).toHaveScreenshot('radio-group-all-variants.png');
  });
});
