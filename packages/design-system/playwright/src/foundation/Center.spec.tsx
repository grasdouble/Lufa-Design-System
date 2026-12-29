import { expect, test } from '@playwright/experimental-ct-react';

import { Center } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode } from '../support/contrast';

test.describe('Center', () => {
  test('should center its content on both axes and size inline ones to their content', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <Center style={{ height: '100px' }} data-testid="block">
          <div style={{ width: '50px', height: '20px' }} />
        </Center>
        <Center inline style={{ height: '60px', minWidth: '90px' }} data-testid="inline">
          <div style={{ width: '50px', height: '20px' }} />
        </Center>
      </div>
    );
    for (const [id, width, height] of [
      ['block', 400, 100],
      ['inline', 90, 60],
    ] as const) {
      const center = (await component.getByTestId(id).boundingBox())!;
      const child = (await component.getByTestId(id).locator('div').boundingBox())!;
      expect(center).toMatchObject({ width, height });
      expect(child).toEqual({
        x: center.x + (width - 50) / 2,
        y: center.y + (height - 20) / 2,
        width: 50,
        height: 20,
      });
    }
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <Center>
        <button>Click me</button>
      </Center>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('visual regression - all variants', async ({ mount }) => {
      const component = await mount(
        <div style={{ padding: '32px', backgroundColor: 'var(--lufa-semantic-ui-background-page)', width: '800px' }}>
          <h1
            style={{
              marginBottom: '24px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: 'var(--lufa-semantic-ui-text-primary)',
            }}
          >
            Center Component - All Variants
          </h1>

          {/* Section 1: Default */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Default (flex)
            </h2>
            <Center
              style={{ width: '300px', height: '100px', border: '1px solid var(--lufa-semantic-ui-border-default)' }}
            >
              <div style={{ backgroundColor: '#aaaaff', padding: '8px' }}>Centered Item</div>
            </Center>
          </section>

          {/* Section 2: Inline */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Inline (inline-flex)
            </h2>
            <div style={{ border: '1px solid var(--lufa-semantic-ui-border-default)', padding: '8px' }}>
              Text before{' '}
              <Center inline style={{ border: '1px dashed var(--lufa-semantic-ui-border-default)', padding: '8px' }}>
                <div style={{ backgroundColor: '#aaffaa', padding: '4px' }}>Inline Center</div>
              </Center>{' '}
              text after
            </div>
          </section>
        </div>
      );
      await component.page().waitForLoadState('networkidle');
      await expect(component).toHaveScreenshot('center-all-variants.png');
    });
  });
});
