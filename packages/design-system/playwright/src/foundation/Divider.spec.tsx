/**
 * Divider Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { DividerProps } from '@grasdouble/lufa_design-system';
import { Divider } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';

const line = (emphasis: string) => ({
  'background-color': token(`component-divider-emphasis-${emphasis}-color`),
  height: token(`component-divider-emphasis-${emphasis}-thickness`),
});
const dashes = (direction: string, emphasis: string) =>
  `repeating-linear-gradient(${direction},
    ${token(`component-divider-emphasis-${emphasis}-color`)} 0,
    ${token(`component-divider-emphasis-${emphasis}-color`)} ${token('component-divider-dash-size')},
    transparent ${token('component-divider-dash-size')},
    transparent ${token('component-divider-dash-gap')})`;

const CASES: PropCase<DividerProps>[] = [
  {
    id: 'default',
    props: {},
    styles: { ...line('default'), margin: `${token('component-divider-spacing-default')} 0px` },
  },
  ...casesFor<DividerProps>()(
    'emphasis',
    { subtle: 'subtle', default: 'default', moderate: 'moderate', strong: 'strong', bold: 'bold' },
    line
  ),
  {
    id: 'vertical',
    props: { orientation: 'vertical' },
    styles: {
      'background-color': token('component-divider-emphasis-default-color'),
      width: token('component-divider-emphasis-default-thickness'),
    },
  },
  {
    id: 'dashed',
    props: { lineStyle: 'dashed' },
    styles: { 'background-color': 'transparent', 'background-image': dashes('to right', 'default') },
  },
  {
    id: 'vertical, dashed and bold',
    props: { orientation: 'vertical', lineStyle: 'dashed', emphasis: 'bold' },
    styles: {
      'background-color': 'transparent',
      'background-image': dashes('to bottom', 'bold'),
      width: token('component-divider-emphasis-bold-thickness'),
    },
  },
];

test.describe('Divider Component', () => {
  test('should draw every emphasis and line style', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Divider key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should be exposed as a separator with its orientation, whatever its element', async ({ mount }) => {
    const component = await mount(
      <div>
        <Divider data-testid="hr" />
        <Divider as="div" data-testid="div" />
        <Divider orientation="vertical" data-testid="vertical" />
      </div>
    );
    for (const [id, orientation, tag, role] of [
      ['hr', 'horizontal', 'HR', null],
      ['div', 'horizontal', 'DIV', 'separator'],
      ['vertical', 'vertical', 'DIV', 'separator'],
    ] as const) {
      const divider = component.getByTestId(id);
      await expect(divider).toHaveRole('separator');
      await expect(divider).toHaveAttribute('aria-orientation', orientation);
      await expect(divider).toHaveJSProperty('tagName', tag);
      expect(await divider.getAttribute('role')).toBe(role);
    }
  });

  for (const spacing of ['compact', 'default', 'comfortable'] as const) {
    const pixels = { compact: 8, default: 16, comfortable: 24 }[spacing];

    test(`${spacing} spacing separates a horizontal divider vertically without overflow`, async ({ mount }) => {
      const component = await mount(
        <div style={{ display: 'flow-root', width: '400px' }}>
          <Divider spacing={spacing} data-testid="divider" />
        </div>
      );
      const parent = (await component.boundingBox())!;
      const box = (await component.getByTestId('divider').boundingBox())!;
      expect(box.x).toBeCloseTo(parent.x, 1);
      expect(box.width).toBeCloseTo(400, 1);
      expect(box.y - parent.y).toBeCloseTo(pixels, 1);
      expect(parent.y + parent.height - (box.y + box.height)).toBeCloseTo(pixels, 1);
    });

    test(`${spacing} spacing separates a vertical divider horizontally without overflow`, async ({ mount }) => {
      const component = await mount(
        <div style={{ display: 'flex', width: '400px', height: '100px' }}>
          <div data-testid="before" style={{ width: '50px' }} />
          <Divider orientation="vertical" spacing={spacing} data-testid="divider" />
          <div data-testid="after" style={{ width: '50px' }} />
        </div>
      );
      const parent = (await component.boundingBox())!;
      const before = (await component.getByTestId('before').boundingBox())!;
      const box = (await component.getByTestId('divider').boundingBox())!;
      const after = (await component.getByTestId('after').boundingBox())!;
      expect(box.y).toBeCloseTo(parent.y, 1);
      expect(box.height).toBeCloseTo(100, 1);
      expect(box.x - (before.x + before.width)).toBeCloseTo(pixels, 1);
      expect(after.x - (box.x + box.width)).toBeCloseTo(pixels, 1);
    });
  }

  test('a vertical divider fits a block parent', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px', height: '100px' }}>
        <Divider orientation="vertical" data-testid="divider" />
      </div>
    );
    const parent = (await component.boundingBox())!;
    const box = (await component.getByTestId('divider').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(parent.y);
    expect(box.y + box.height).toBeLessThanOrEqual(parent.y + parent.height);
  });

  for (const orientation of ['horizontal', 'vertical'] as const) {
    test(`${orientation} lines stay visible in forced colors`, async ({ mount, page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const component = await mount(
        <div style={{ display: 'flex', height: '100px', color: 'CanvasText', backgroundColor: 'Canvas' }}>
          <Divider orientation={orientation} data-testid="solid" />
          <Divider orientation={orientation} lineStyle="dashed" data-testid="dashed" />
        </div>
      );
      const text = await component.evaluate((element) => getComputedStyle(element).color);
      await expect(component).not.toHaveCSS('background-color', text);
      await expect(component.getByTestId('solid')).toHaveCSS('background-color', text);
      const dashes = await component
        .getByTestId('dashed')
        .evaluate((element) => getComputedStyle(element).backgroundImage);
      expect(dashes).toContain(text);
    });
  }

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(<Divider />);
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const emphasisLevels = ['subtle', 'default', 'moderate', 'strong', 'bold'] as const;
      const spacingValues = ['compact', 'default', 'comfortable'] as const;
      const lineStyles = ['solid', 'dashed'] as const;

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
            Divider Component - All Variants
          </h1>

          {/* Section 1: Horizontal Emphasis Levels */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Horizontal Dividers - Emphasis Levels
            </h2>
            {emphasisLevels.map((emphasis) => (
              <div key={emphasis} style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)', marginBottom: '8px' }}>
                  emphasis=&quot;{emphasis}&quot;
                </p>
                <Divider emphasis={emphasis} />
              </div>
            ))}
          </section>

          {/* Section 2: Vertical Dividers */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Vertical Dividers - Emphasis Levels
            </h2>
            <div style={{ display: 'flex', gap: '24px', height: '120px', alignItems: 'stretch' }}>
              {emphasisLevels.map((emphasis) => (
                <div key={emphasis} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)' }}>{emphasis}</div>
                  <Divider orientation="vertical" emphasis={emphasis} />
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Line Styles */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Line Styles
            </h2>
            {lineStyles.map((lineStyle) => (
              <div key={lineStyle} style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)', marginBottom: '8px' }}>
                  lineStyle=&quot;{lineStyle}&quot;
                </p>
                <Divider lineStyle={lineStyle} emphasis="strong" />
              </div>
            ))}
          </section>

          {/* Section 4: Spacing Variants */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Spacing Variants
            </h2>
            {spacingValues.map((spacing) => (
              <div key={spacing} style={{ marginBottom: '24px' }}>
                <div
                  style={{
                    backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                    padding: '8px',
                    color: 'var(--lufa-semantic-ui-text-primary)',
                  }}
                >
                  spacing=&quot;{spacing}&quot; (above)
                </div>
                <Divider spacing={spacing} emphasis="strong" />
                <div
                  style={{
                    backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                    padding: '8px',
                    color: 'var(--lufa-semantic-ui-text-primary)',
                  }}
                >
                  spacing=&quot;{spacing}&quot; (below)
                </div>
              </div>
            ))}
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('divider-all-variants.png');
    });
  });
});
