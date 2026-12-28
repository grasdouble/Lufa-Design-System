/**
 * Badge Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { BadgeProps } from '@grasdouble/lufa_design-system';
import { Badge } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyle, expectStyles, token } from '../support/styles';

const badgeCases = casesFor<BadgeProps>();
const variant = (name: string) => ({
  'background-color': token(`component-badge-variant-${name}-background`),
  color: token(`component-badge-variant-${name}-text`),
  border: `${token('semantic-ui-border-width-thin')} solid ${token(`component-badge-variant-${name}-border`)}`,
});
const size = (name: string) => ({
  'padding-block': token(`component-badge-padding-${name}-block`),
  'padding-inline': token(`component-badge-padding-${name}-inline`),
  'font-size': token(`component-badge-font-size-${name}`),
});

const CASES: PropCase<BadgeProps>[] = [
  { id: 'default', props: {}, styles: { display: 'inline-flex', ...variant('default'), ...size('default') } },
  ...badgeCases(
    'variant',
    { default: 'default', success: 'success', danger: 'error', warning: 'warning', info: 'info' },
    variant
  ),
  ...badgeCases('size', { sm: 'compact', md: 'default', lg: 'large' }, size),
];

test.describe('Badge Component', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Badge key={id} data-testid={id} {...props}>
            New
          </Badge>
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test.describe('Dot Indicator', () => {
    test('should draw a round dot in the text color, only when asked, that is not announced', async ({ mount }) => {
      const component = await mount(
        <div>
          <Badge data-testid="without">Offline</Badge>
          <Badge dot variant="success" data-testid="with">
            Online
          </Badge>
        </div>
      );
      const dot = component.getByTestId('with').locator('[aria-hidden="true"]');

      await expect(component.getByTestId('without').locator('[aria-hidden]')).toHaveCount(0);
      await expect(dot).toBeVisible();
      await expectStyle(dot, {
        width: token('component-badge-dot-size'),
        height: token('component-badge-dot-size'),
        'background-color': token('component-badge-variant-success-text'),
        'border-radius': '50%',
      });
      await expect(component).toMatchAriaSnapshot('- text: Offline Online');
    });

    test('should keep the dot visible in forced colors', async ({ mount, page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const component = await mount(<Badge dot>Online</Badge>);
      const colors = await component.evaluate((element) => ({
        dot: getComputedStyle(element.querySelector('[aria-hidden]')!).backgroundColor,
        text: getComputedStyle(element).color,
        surface: getComputedStyle(element).backgroundColor,
      }));
      expect(colors.dot).toBe(colors.text);
      expect(colors.dot).not.toBe(colors.surface);
    });

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`should tighten the padding on the side of the dot in ${dir}`, async ({ mount }) => {
        const component = await mount(
          <div dir={dir}>
            <Badge dot>Online</Badge>
          </div>
        );
        const badge = component.locator('> span');
        await expectStyle(badge, {
          'padding-inline-start': token('semantic-ui-spacing-tight'),
          'padding-inline-end': token('component-badge-padding-default-inline'),
        });
        const box = (await badge.boundingBox())!;
        const dot = (await badge.locator('[aria-hidden]').boundingBox())!;
        expect(dot.x < box.x + box.width / 2).toBe(dir === 'ltr');
      });
    }
  });

  test('should have sufficient color contrast in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <div>
        {(['default', 'success', 'danger', 'warning', 'info'] as const).map((variant) => (
          <Badge key={variant} variant={variant} dot>
            {variant}
          </Badge>
        ))}
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const variants = ['default', 'success', 'danger', 'warning', 'info'] as const;
      const sizes = ['sm', 'md', 'lg'] as const;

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
            Badge Component - All Variants
          </h1>

          {/* Section 1: Variants */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Variants
            </h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {variants.map((variant) => (
                <Badge key={variant} variant={variant}>
                  {variant}
                </Badge>
              ))}
            </div>
          </section>

          {/* Section 2: Sizes */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Sizes
            </h2>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {sizes.map((size) => (
                <Badge key={size} size={size}>
                  {size}
                </Badge>
              ))}
            </div>
          </section>

          {/* Section 3: With Dot Indicator */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              With Dot Indicator
            </h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {variants.map((variant) => (
                <Badge key={variant} dot variant={variant}>
                  {variant}
                </Badge>
              ))}
            </div>
          </section>

          {/* Section 4: Numeric Badges */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Numeric Badges
            </h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Badge variant="danger">1</Badge>
              <Badge variant="danger">9</Badge>
              <Badge variant="danger">99</Badge>
              <Badge variant="danger">999</Badge>
            </div>
          </section>

          {/* Section 5: Size x Variant Combinations */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Size × Variant Combinations
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {sizes.map((size) => (
                <div key={size} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ width: '60px', fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)' }}>
                    {size}:
                  </div>
                  {variants.map((variant) => (
                    <Badge key={variant} variant={variant} size={size}>
                      {variant}
                    </Badge>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* Section 6: Real World Examples */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Real World Examples
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--lufa-semantic-ui-text-primary)' }}>Status:</span>
                <Badge variant="success">Active</Badge>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--lufa-semantic-ui-text-primary)' }}>Notifications</span>
                <Badge variant="danger" dot>
                  3
                </Badge>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--lufa-semantic-ui-text-primary)' }}>Version:</span>
                <Badge variant="info" size="sm">
                  Beta
                </Badge>
              </div>
            </div>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('badge-all-variants.png');
    });

    test('should match snapshot in high-contrast mode', async ({ mount, page }) => {
      const variants = ['default', 'success', 'danger', 'warning', 'info'] as const;

      await page.evaluate(() => {
        document.documentElement.setAttribute('data-mode', 'high-contrast');
      });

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
            Badge Component - High Contrast Mode
          </h1>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {variants.map((variant) => (
              <Badge key={variant} variant={variant}>
                {variant}
              </Badge>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '16px' }}>
            {variants.map((variant) => (
              <Badge key={variant} dot variant={variant}>
                {variant} dot
              </Badge>
            ))}
          </div>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);
      await expect(component).toHaveScreenshot('badge-high-contrast.png');

      await page.evaluate(() => {
        document.documentElement.setAttribute('data-mode', 'light');
      });
    });
  });
});
