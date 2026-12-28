/**
 * Icon Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { IconProps } from '@grasdouble/lufa_design-system';
import { Icon } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
} from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';

const iconCases = casesFor<IconProps>();
const square = (size: string) => ({ width: size, height: size });

const SIZE_CASES: PropCase<IconProps>[] = [
  { id: 'default', props: {}, styles: square(token('component-shared-icon-size-md')) },
  ...iconCases(
    'size',
    {
      xs: token('component-shared-icon-size-xs'),
      sm: token('component-shared-icon-size-sm'),
      md: token('component-shared-icon-size-md'),
      lg: token('component-shared-icon-size-lg'),
      xl: token('component-shared-icon-size-xl'),
    },
    square
  ),
];

const COLOR_CASES: PropCase<IconProps>[] = [
  { id: 'default', props: {}, styles: { color: 'inherit' } },
  ...iconCases(
    'color',
    {
      currentColor: 'inherit',
      primary: token('semantic-ui-text-primary'),
      secondary: token('semantic-ui-text-secondary'),
      success: token('semantic-ui-text-success'),
      error: token('semantic-ui-text-error'),
      warning: token('semantic-ui-text-warning'),
      info: token('semantic-ui-text-info'),
      muted: token('semantic-ui-text-tertiary'),
    },
    'color'
  ),
];

/** Typed as a record, so an icon added to the component does not go untested. */
const NAMES = Object.keys({
  user: true,
  home: true,
  settings: true,
  menu: true,
  search: true,
  check: true,
  x: true,
  plus: true,
  minus: true,
  edit: true,
  trash: true,
  save: true,
  download: true,
  upload: true,
  'chevron-down': true,
  'chevron-up': true,
  'chevron-left': true,
  'chevron-right': true,
  'chevrons-up-down': true,
  'arrow-left': true,
  'arrow-right': true,
  'alert-circle': true,
  info: true,
  'check-circle': true,
  'x-circle': true,
  'external-link': true,
  eye: true,
  'eye-off': true,
  heart: true,
  star: true,
  loader: true,
} satisfies Record<IconProps['name'], true>) as IconProps['name'][];

test.describe('Icon Component', () => {
  test('should draw a different glyph for every name', async ({ mount }) => {
    const component = await mount(
      <div>
        {NAMES.map((name) => (
          <Icon key={name} name={name} data-testid={name} />
        ))}
      </div>
    );
    const glyphs = await component.locator('svg').evaluateAll((svgs) => svgs.map((svg) => svg.innerHTML));
    expect(glyphs).toHaveLength(NAMES.length);
    expect(glyphs).not.toContain('');
    expect(new Set(glyphs).size).toBe(NAMES.length);
  });

  test('should draw the glyph at the token size of every size', async ({ mount }) => {
    const component = await mount(
      <div>
        {SIZE_CASES.map(({ id, props }) => (
          <Icon key={id} name="star" data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, SIZE_CASES);
    for (const { id } of SIZE_CASES) {
      const icon = component.getByTestId(id);
      expect(await icon.locator('svg').boundingBox(), id).toEqual(await icon.boundingBox());
    }
  });

  test('should draw the glyph in every color', async ({ mount }) => {
    const component = await mount(
      <div style={{ color: 'rgb(1, 2, 3)' }}>
        {COLOR_CASES.map(({ id, props }) => (
          <Icon key={id} name="star" data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, COLOR_CASES);
    for (const { id } of COLOR_CASES) {
      const icon = component.getByTestId(id);
      const color = await icon.evaluate((element) => getComputedStyle(element).color);
      await expect(icon.locator('svg'), id).toHaveCSS('stroke', color);
    }
  });

  test.describe('Accessibility', () => {
    test('should be an image named by its title', async ({ mount }) => {
      const component = await mount(
        <button>
          <Icon name="settings" title="Settings" />
        </button>
      );
      await expect(component).toHaveAccessibleName('Settings');
      await expect(component.getByRole('img')).toHaveCount(1);
      await expect(component.getByRole('img')).toHaveAccessibleName('Settings');
      await expect(component).toHaveText('');
    });

    test('should be hidden from assistive technologies without a title', async ({ mount }) => {
      const component = await mount(
        <button>
          <Icon name="plus" /> Add item
        </button>
      );
      await expect(component).toHaveAccessibleName('Add item');
      await expect(component.locator('span')).toHaveAttribute('aria-hidden', 'true');
      await expect(component.getByRole('img')).toHaveCount(0);
    });

    test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
      await mount(<Icon name="check" title="Accessible icon" />);
      await expectAccessibleInEveryMode(page);
    });

    THEME_MODES.forEach((mode) => {
      test(`should give every color the contrast of text in ${mode} mode`, async ({ mount, page }) => {
        const colors = [
          'currentColor',
          'primary',
          'secondary',
          'success',
          'error',
          'warning',
          'info',
          'muted',
        ] as const;
        await setThemeMode(page, mode);
        const component = await mount(
          <div>
            {colors.map((color) => (
              <Icon key={color} name="check" color={color} title={color} />
            ))}
          </div>
        );
        for (const color of colors) {
          const ratio = await paintedContrast(component.getByRole('img', { name: color }), 'color', 'own');
          expect.soft(ratio, color).toBeGreaterThanOrEqual(textContrast(mode));
        }
      });
    });
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const sizeValues = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
      const colorValues = [
        'currentColor',
        'primary',
        'secondary',
        'success',
        'error',
        'warning',
        'info',
        'muted',
      ] as const;
      const iconSamples = ['user', 'check', 'heart', 'star', 'alert-circle'] as const;

      const component = await mount(
        <div
          style={{
            padding: '32px',
            background: 'var(--lufa-semantic-ui-background-page)',
            width: '800px',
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
            Icon Component - All Variants
          </h1>

          {/* Section 1: Size Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Size Values
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
              {sizeValues.map((value) => (
                <div key={value} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    size=&quot;{value}&quot;
                  </div>
                  <Icon name="star" size={value} />
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Color Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Color Values
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '16px',
              }}
            >
              {colorValues.map((value) => (
                <div key={value} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    color=&quot;{value}&quot;
                  </div>
                  <Icon name="heart" size="lg" color={value} />
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Icon Samples */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Icon Samples
            </h2>
            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
              {iconSamples.map((iconName) => (
                <div key={iconName} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    {iconName}
                  </div>
                  <Icon name={iconName} size="lg" />
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Real-World Usage */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Real-World Usage
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Button with icon */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  border: '1px solid #ccc',
                  borderRadius: '6px',
                  width: 'fit-content',
                }}
              >
                <Icon name="plus" size="sm" />
                <span>Add Item</span>
              </div>

              {/* Status message */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  background: '#d1fae5',
                  border: '1px solid #10b981',
                  borderRadius: '6px',
                }}
              >
                <Icon name="check-circle" size="md" color="success" />
                <span style={{ color: '#065f46' }}>Success message</span>
              </div>

              {/* Icon-only buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <div
                  style={{
                    padding: '8px',
                    border: '1px solid #ccc',
                    borderRadius: '6px',
                  }}
                >
                  <Icon name="settings" size="md" />
                </div>
                <div
                  style={{
                    padding: '8px',
                    border: '1px solid #ccc',
                    borderRadius: '6px',
                  }}
                >
                  <Icon name="search" size="md" />
                </div>
                <div
                  style={{
                    padding: '8px',
                    border: '1px solid #dc2626',
                    borderRadius: '6px',
                  }}
                >
                  <Icon name="trash" size="md" color="error" />
                </div>
              </div>
            </div>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('icon-all-variants.png');
    });
  });
});
