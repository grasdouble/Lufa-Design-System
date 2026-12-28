import { expect, test } from '@playwright/experimental-ct-react';

import type { TextareaProps } from '@grasdouble/lufa_design-system';
import { FormField, Textarea } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { SIZES } from '../support/choice';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { casesFor, expectStyle, expectStyles, token } from '../support/styles';

const LONG_TEXT = Array.from({ length: 12 }, (_, index) => `Line ${index}`).join('\n');

const border = (color: string, line = 'solid') =>
  `${token('component-input-border-width')} ${line} ${token(`component-input-border-${color}`)}`;
const DISABLED = {
  'background-color': token('component-input-background-disabled'),
  color: token('semantic-ui-text-tertiary'),
  border: border('disabled'),
  cursor: token('component-input-state-disabled-cursor'),
  'outline-style': 'none',
};
const CASES: PropCase<TextareaProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      'background-color': token('component-input-background-default'),
      color: token('component-input-text-default'),
      border: border('default'),
      'border-radius': token('component-input-border-radius'),
      'outline-style': 'none',
      resize: 'vertical',
      'field-sizing': 'fixed',
    },
  },
  {
    // The second line inside the border is the cue that is not a color.
    id: 'error',
    props: { error: true },
    styles: { border: border('error'), outline: border('error'), 'outline-offset': '-2px' },
  },
  { id: 'read-only', props: { readOnly: true }, styles: { border: border('default', 'dashed') } },
  { id: 'disabled', props: { disabled: true }, styles: DISABLED },
  { id: 'disabled with an error', props: { disabled: true, error: true }, styles: DISABLED },
  { id: 'autoGrow', props: { autoGrow: true }, styles: { resize: 'none', 'field-sizing': 'content' } },
  { id: 'autoGrow and resize', props: { autoGrow: true, resize: 'vertical' }, styles: { resize: 'vertical' } },
  ...casesFor<TextareaProps>()('resize', { none: 'none', vertical: 'vertical' }, 'resize'),
  ...casesFor<TextareaProps>()('size', { sm: 'sm', md: 'md', lg: 'lg' }, (size) => ({
    'min-height': token(`component-input-height-${size}`),
    'padding-block': token(`component-input-padding-${size}-block`),
    'padding-inline': token(`component-input-padding-${size}-inline`),
    'font-size': token(`component-input-font-size-${size}`),
  })),
];

test.describe('Textarea', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Textarea key={id} aria-label={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should look disabled inside a disabled fieldset', async ({ mount }) => {
    const component = await mount(
      <fieldset disabled>
        <Textarea aria-label="Inherited" data-testid="inherited" />
        <Textarea aria-label="Invalid" data-testid="invalid" error />
      </fieldset>
    );
    await expectStyles(component, [
      { id: 'inherited', styles: DISABLED },
      { id: 'invalid', styles: DISABLED },
    ]);
  });

  test('should change its border on hover, unless invalid', async ({ mount }) => {
    const component = await mount(
      <div>
        <Textarea aria-label="Valid" />
        <Textarea aria-label="Invalid one" error />
      </div>
    );
    const valid = component.getByRole('textbox', { name: 'Valid', exact: true });
    await valid.hover();
    await expectStyle(valid, { border: border('hover') });
    const invalid = component.getByRole('textbox', { name: 'Invalid one' });
    await invalid.hover();
    await expectStyle(invalid, { border: border('error') });
  });

  test('should set aria-invalid with error, and stay focusable when read-only', async ({ mount, page }) => {
    const component = await mount(<Textarea aria-label="Log" error readOnly value="Done" />);
    await expect(component).toHaveAttribute('aria-invalid', 'true');
    await page.keyboard.press('Tab');
    await expect(component).toBeFocused();
  });

  for (const size of SIZES) {
    test(`should grow with its content, never below its rows, in size ${size}`, async ({ mount }) => {
      const component = await mount(
        <div>
          <Textarea aria-label="Fixed" size={size} rows={4} />
          <Textarea aria-label="Growing" size={size} rows={4} autoGrow />
        </div>
      );
      const height = async (name: string) => (await component.getByRole('textbox', { name }).boundingBox())!.height;
      const fixed = await height('Fixed');
      expect(await height('Growing')).toBeCloseTo(fixed, 0);

      for (const name of ['Fixed', 'Growing']) await component.getByRole('textbox', { name }).fill(LONG_TEXT);
      expect(await height('Fixed')).toBe(fixed);
      expect(await height('Growing')).toBeGreaterThan(fixed * 1.5);
      const overflow = await component
        .getByRole('textbox', { name: 'Growing' })
        .evaluate((element) => element.scrollHeight - element.clientHeight);
      expect(overflow).toBe(0);
    });
  }

  test('should keep its invalid cue and focus outline in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(<Textarea aria-label="Message" error />);
    await expect(component).toHaveCSS('outline', /solid 1px$/);
    await page.keyboard.press('Tab');
    await expect(component).toHaveCSS('outline', /solid 2px$/);
    await expect(component).not.toHaveCSS('outline-color', /, 0\)$/);
  });
});

test.describe('Textarea contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        <FormField label="Message" description="Plain text.">
          <Textarea placeholder="Write here" />
        </FormField>
        <FormField label="Bio" errorMessage="Too short." required>
          <Textarea defaultValue="Hi" />
        </FormField>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show borders, focus and disabled text in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div>
          <Textarea aria-label="Valid" />
          <Textarea aria-label="Invalid" error />
          <Textarea aria-label="Disabled" disabled defaultValue="Text" />
        </div>
      );
      for (const name of ['Valid', 'Invalid']) {
        const textarea = component.getByRole('textbox', { name, exact: true });
        for (const backdrop of ['own', 'surrounding'] as const) {
          const contrast = await paintedContrast(textarea, 'border-top-color', backdrop);
          expect.soft(contrast, `${name} border, ${backdrop} backdrop`).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
        await page.keyboard.press('Tab');
        await expect(textarea).toBeFocused();
        const ring = await paintedContrast(textarea, 'box-shadow', 'surrounding');
        expect.soft(ring, `${name} focus ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      const disabled = component.getByRole('textbox', { name: 'Disabled' });
      await expect(disabled).toHaveCSS('opacity', '1');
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
            <Textarea size={size} rows={2} defaultValue="Some text" />
          </FormField>
        ))}
        <FormField label="Placeholder">
          <Textarea rows={2} placeholder="Write here" />
        </FormField>
        <FormField label="Invalid" errorMessage="Too short." required>
          <Textarea rows={2} defaultValue="Hi" />
        </FormField>
        <FormField label="Disabled">
          <Textarea rows={2} disabled defaultValue="Some text" />
        </FormField>
        <FormField label="Read-only">
          <Textarea rows={2} readOnly value="Some text" />
        </FormField>
        <FormField label="Auto-grow">
          <Textarea rows={2} autoGrow defaultValue={'One\nTwo\nThree\nFour'} />
        </FormField>
      </div>
    );
    await expect(component).toHaveScreenshot('textarea-all-variants.png');
  });
});
