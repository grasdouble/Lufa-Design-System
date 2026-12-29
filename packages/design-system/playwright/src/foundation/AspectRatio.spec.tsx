/**
 * AspectRatio Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import { AspectRatio } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode } from '../support/contrast';

/** Ratios with a generated class, then ratios computed at runtime. */
const RATIOS = [16 / 9, 4 / 3, 1, 9 / 16, 3 / 2, 21 / 9, 3 / 4, 2.5, 0.8];

test.describe('AspectRatio Component', () => {
  test('gives every ratio its proportional height, filled by the content', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <AspectRatio data-testid="default">
          <div style={{ width: '100%', height: '100%' }} />
        </AspectRatio>
        {RATIOS.map((ratio) => (
          <AspectRatio key={ratio} ratio={ratio} data-testid={`${ratio}`}>
            <div style={{ width: '100%', height: '100%' }} />
          </AspectRatio>
        ))}
      </div>
    );
    const expected: [string, number][] = [
      ['default', 16 / 9],
      ...RATIOS.map((ratio): [string, number] => [`${ratio}`, ratio]),
    ];
    for (const [id, ratio] of expected) {
      const element = component.getByTestId(id);
      const box = (await element.boundingBox())!;
      expect.soft(box.width, id).toBeCloseTo(400, 0);
      expect.soft(box.height, id).toBeCloseTo(400 / ratio, 0);
      expect.soft(await element.locator('div > div').boundingBox(), id).toEqual(box);
    }
  });

  test('keeps the proportions of a custom ratio when consumer styles are passed', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <AspectRatio ratio={2.5} style={{ opacity: 0.5 }} data-testid="aspect-ratio" />
      </div>
    );
    const element = component.getByTestId('aspect-ratio');
    await expect(element).toHaveCSS('opacity', '0.5');
    expect((await element.boundingBox())!.height).toBeCloseTo(160, 0);
  });

  test('does not let a nested custom ratio change its parent ratio', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <AspectRatio ratio={1} data-testid="outer">
          <AspectRatio ratio={2.5} data-testid="inner" />
        </AspectRatio>
      </div>
    );
    expect((await component.getByTestId('outer').boundingBox())!.height).toBeCloseTo(400, 0);
    expect((await component.getByTestId('inner').boundingBox())!.height).toBeCloseTo(160, 0);
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <AspectRatio>
        <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E" alt="Test image" />
      </AspectRatio>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all common ratios', async ({ mount }) => {
      const ratios = [
        { ratio: 16 / 9, label: '16:9 Widescreen' },
        { ratio: 4 / 3, label: '4:3 Classic' },
        { ratio: 3 / 2, label: '3:2 Photography' },
        { ratio: 1, label: '1:1 Square' },
        { ratio: 9 / 16, label: '9:16 Portrait' },
        { ratio: 21 / 9, label: '21:9 Ultrawide' },
        { ratio: 3 / 4, label: '3:4 Portrait Photo' },
      ];

      const component = await mount(
        <div
          style={{
            padding: '32px',
            background: 'var(--lufa-semantic-ui-background-page)',
            width: '900px',
          }}
        >
          <h1
            style={{
              marginBottom: '24px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: 'var(--lufa-semantic-ui-text-primary)',
            }}
          >
            AspectRatio Component - All Ratios
          </h1>

          {ratios.map(({ ratio, label }) => (
            <div key={label} style={{ marginBottom: '32px' }}>
              <h2
                style={{
                  marginBottom: '12px',
                  fontSize: '16px',
                  fontWeight: '600',
                  color: 'var(--lufa-semantic-ui-text-secondary)',
                }}
              >
                {label} (ratio={ratio.toFixed(4)})
              </h2>
              <div style={{ maxWidth: ratio >= 1 ? '400px' : '200px' }}>
                <AspectRatio ratio={ratio}>
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '14px',
                      fontWeight: '600',
                    }}
                  >
                    {label}
                  </div>
                </AspectRatio>
              </div>
            </div>
          ))}
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('aspect-ratio-all-ratios.png');
    });
  });
});
