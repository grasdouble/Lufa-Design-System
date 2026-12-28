/**
 * Textarea: rows, resizing and growth. Its states and sizes are those of every text-like field, so
 * FormControls.spec.tsx covers them.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { TextareaProps } from '@grasdouble/lufa_design-system';
import { FormField, Textarea } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { SIZES } from '../support/choice';
import { casesFor, expectStyles } from '../support/styles';

const LONG_TEXT = Array.from({ length: 12 }, (_, index) => `Line ${index}`).join('\n');

const CASES: PropCase<TextareaProps>[] = [
  { id: 'default', props: {}, styles: { resize: 'vertical', 'field-sizing': 'fixed' } },
  { id: 'autoGrow', props: { autoGrow: true }, styles: { resize: 'none', 'field-sizing': 'content' } },
  { id: 'autoGrow and resize', props: { autoGrow: true, resize: 'vertical' }, styles: { resize: 'vertical' } },
  ...casesFor<TextareaProps>()('resize', { none: 'none', vertical: 'vertical' }, 'resize'),
];

test.describe('Textarea', () => {
  test('should apply every value of its own props', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Textarea key={id} aria-label={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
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
