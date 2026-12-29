/**
 * Label Component - Playwright Component Tests
 *
 * The element contract (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import { Input, Label } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode } from '../support/contrast';
import { expectStyle, token } from '../support/styles';

test.describe('Label', () => {
  test('should use the label tokens', async ({ mount }) => {
    const component = await mount(
      <div>
        <Label>Email</Label>
      </div>
    );
    await expectStyle(component.locator('label'), {
      display: 'block',
      'font-size': token('component-input-label-font-size'),
      'font-weight': token('component-input-label-font-weight'),
      color: token('component-input-label-color'),
      'margin-bottom': token('component-input-label-spacing'),
    });
  });

  test('should name its control and focus it when clicked', async ({ mount }) => {
    const component = await mount(
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" />
      </div>
    );
    const input = component.getByRole('textbox', { name: 'Email', exact: true });
    await expect(input).not.toBeFocused();
    await component.getByText('Email').click();
    await expect(input).toBeFocused();
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" />
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot - all variants', async ({ mount }) => {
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
          Label Component - All Variants
        </h1>

        {/* Section 1: Default Label */}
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
          <Label>Default Label</Label>
        </section>

        {/* Section 2: With Input */}
        <section style={{ marginBottom: '24px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Associated with Input
          </h2>
          <Label htmlFor="test-input">Test Label</Label>
          <Input id="test-input" placeholder="Input field" />
        </section>

        {/* Section 3: Polymorphic (as span) */}
        <section>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            As Span Element
          </h2>
          <Label as="span">Span Label</Label>
        </section>
      </div>
    );

    await component.page().evaluate(() => document.fonts.ready);
    await expect(component).toHaveScreenshot('label-all-variants.png');
  });
});
