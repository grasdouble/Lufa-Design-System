/**
 * Button Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to, as a button and as an
 * anchor. The element contract (tag, ref, HTML attributes, class name) is covered in
 * ElementContract.spec.tsx.
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import type { ButtonProps } from '@grasdouble/lufa_design-system';
import { Button, Icon } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { casesFor, expectStyle, expectStyles, token } from '../support/styles';
import { AnchorButtonHarness, CustomSubmitHarness, RouterButtonHarness } from './Button.harness';

const buttonCases = casesFor<ButtonProps>();

/** Token name of each variant. */
const VARIANTS = {
  primary: 'primary',
  secondary: 'secondary',
  success: 'success',
  danger: 'destructive',
  warning: 'warning',
  info: 'info',
  neutral: 'neutral',
};
const text = (name: string) =>
  name === 'neutral' ? token('semantic-ui-text-secondary') : token(`semantic-interactive-action-${name}-default`);

const APPEARANCES = {
  solid: (name: string) => ({
    'background-color': token(`component-button-type-solid-variant-${name}-background-default`),
    color: token(`component-button-type-solid-variant-${name}-text`),
    'border-width': '0px',
    'border-style': 'none',
  }),
  outline: (name: string) => ({
    'background-color': 'transparent',
    color: text(name),
    border: `${token('semantic-ui-border-width-thin')} solid ${name === 'neutral' ? token('semantic-interactive-border-hover') : text(name)}`,
  }),
  ghost: (name: string) => ({
    'background-color': 'transparent',
    color: text(name),
    'border-width': '0px',
    'border-style': 'none',
  }),
};

const SIZES = {
  sm: {
    height: token('semantic-ui-height-sm'),
    'padding-inline': token('semantic-ui-spacing-compact'),
    'font-size': token('semantic-typography-body-small'),
  },
  md: {
    height: token('semantic-ui-height-md'),
    'padding-inline': token('semantic-ui-spacing-default'),
    'font-size': token('semantic-typography-button'),
  },
  lg: {
    height: token('semantic-ui-height-lg'),
    'padding-inline': token('semantic-ui-spacing-comfortable'),
    'font-size': token('semantic-typography-body-large'),
  },
};
const LOADING = {
  opacity: token('semantic-interactive-opacity-loading'),
  cursor: token('component-button-state-loading-cursor'),
  'pointer-events': 'none',
};

const CASES: PropCase<ButtonProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      ...APPEARANCES.solid('primary'),
      ...SIZES.md,
      'border-radius': token('semantic-ui-border-radius-default'),
      cursor: token('component-button-state-default-cursor'),
      opacity: '1',
    },
  },
  ...(['solid', 'outline', 'ghost'] as const).flatMap((appearance) =>
    buttonCases('variant', VARIANTS, APPEARANCES[appearance]).map(({ id, props, styles }) => ({
      id: `${appearance} ${id}`,
      props: { appearance, ...props },
      styles,
    }))
  ),
  { id: 'deprecated type', props: { type: 'ghost' }, styles: APPEARANCES.ghost('primary') },
  {
    id: 'native type and appearance',
    props: { type: 'submit', appearance: 'outline' },
    styles: APPEARANCES.outline('primary'),
  },
  ...Object.entries(SIZES).map(([size, styles]) => ({
    id: `size=${size}`,
    props: { size: size as keyof typeof SIZES },
    styles,
  })),
  ...buttonCases(
    'radius',
    {
      none: '0px',
      sm: token('semantic-ui-border-radius-small'),
      base: token('semantic-ui-border-radius-default'),
      md: token('semantic-ui-border-radius-medium'),
      full: token('semantic-ui-border-radius-full'),
    },
    'border-radius'
  ),
  {
    id: 'disabled',
    props: { disabled: true },
    styles: {
      opacity: token('component-button-state-disabled-opacity'),
      cursor: token('component-button-state-disabled-cursor'),
      'pointer-events': 'none',
    },
  },
  { id: 'loading', props: { loading: true }, styles: LOADING },
  { id: 'disabled and loading', props: { disabled: true, loading: true }, styles: LOADING },
];

/** The drawings of the icons, to tell them apart. */
const readGlyphs = (icons: ReturnType<MountResult['locator']>) =>
  icons.evaluateAll((svgs) => svgs.map((svg) => svg.innerHTML));

test.describe('Button Component', () => {
  for (const as of ['button', 'a'] as const) {
    test(`should apply every prop value to <${as}>`, async ({ mount }) => {
      const component = await mount(
        <div>
          {CASES.map(({ id, props }) => (
            <Button key={id} as={as} data-testid={id} {...props}>
              Save
            </Button>
          ))}
        </div>
      );
      await expectStyles(component, CASES);
    });
  }

  test('should fill its container only when fullWidth', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <Button>Content width</Button>
        <Button fullWidth>Full width</Button>
      </div>
    );
    const width = async (name: string) => (await component.getByRole('button', { name }).boundingBox())!.width;
    expect(await width('Content width')).toBeLessThan(200);
    expect(await width('Full width')).toBe(400);
  });

  test('should set the native type, which is never the deprecated visual one', async ({ mount }) => {
    const component = await mount(
      <div>
        <Button>default</Button>
        <Button type="submit">submit</Button>
        <Button type="reset">reset</Button>
        <Button type="ghost">ghost</Button>
      </div>
    );
    for (const [name, type] of [
      ['default', 'button'],
      ['submit', 'submit'],
      ['reset', 'reset'],
      ['ghost', 'button'],
    ]) {
      await expect(component.getByRole('button', { name })).toHaveAttribute('type', type);
    }
  });

  test('should keep the destination of an anchor, without button attributes', async ({ mount }) => {
    const component = await mount(
      <Button as="a" href="https://example.com" target="_blank" rel="noopener noreferrer">
        External link
      </Button>
    );
    await expect(component).toHaveRole('link');
    await expect(component).toHaveAttribute('href', 'https://example.com');
    await expect(component).toHaveAttribute('target', '_blank');
    await expect(component).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(component).not.toHaveAttribute('type');
  });

  // ============================================
  // TEST SUITE: Icons
  // ============================================

  test.describe('Icons', () => {
    const iconSizes = { sm: 'xs', md: 'sm', lg: 'md' } as const;

    for (const size of ['sm', 'md', 'lg'] as const) {
      test(`should draw its icons around the label at the ${size} size`, async ({ mount }) => {
        const component = await mount(
          <div>
            <Button size={size} iconLeft="check" iconRight="arrow-right">
              Confirm
            </Button>
            <Icon name="check" />
            <Icon name="arrow-right" />
          </div>
        );
        const icons = component.getByRole('button', { name: 'Confirm' }).locator('svg');
        expect(await readGlyphs(icons)).toEqual(await readGlyphs(component.locator('> span svg')));

        const left = (await icons.first().boundingBox())!;
        const label = (await component.getByText('Confirm').boundingBox())!;
        const right = (await icons.last().boundingBox())!;
        expect(left.x + left.width).toBeLessThan(label.x);
        expect(label.x + label.width).toBeLessThan(right.x);

        const pixels = token(`component-shared-icon-size-${iconSizes[size]}`);
        for (const icon of [icons.first(), icons.last()]) await expectStyle(icon, { width: pixels, height: pixels });
      });
    }

    test('should replace the left icon with the spinner while loading', async ({ mount }) => {
      const component = await mount(
        <div>
          <Button loading iconLeft="check" iconRight="arrow-right">
            Saving
          </Button>
          <Icon name="loader" />
          <Icon name="arrow-right" />
        </div>
      );
      const icons = component.getByRole('button', { name: 'Saving' }).locator('svg');
      expect(await readGlyphs(icons)).toEqual(await readGlyphs(component.locator('> span svg')));
    });
  });

  // ============================================
  // TEST SUITE: Activation
  // ============================================

  test.describe('Activation', () => {
    test('should activate once with the pointer, Enter and Space', async ({ mount, page }) => {
      let clicks = 0;
      const component = await mount(
        <Button
          onClick={() => {
            clicks += 1;
          }}
        >
          Save
        </Button>
      );
      await expect(component).not.toHaveAttribute('aria-disabled');
      await expect(component).not.toHaveAttribute('aria-busy');
      await component.click();
      await expect.poll(() => clicks).toBe(1);

      await component.blur();
      await page.keyboard.press('Tab');
      await expect(component).toBeFocused();
      await page.keyboard.press('Enter');
      await expect.poll(() => clicks).toBe(2);
      await page.keyboard.press('Space');
      await expect.poll(() => clicks).toBe(3);
    });

    for (const state of ['disabled', 'loading'] as const) {
      test(`should be announced as ${state}, skipped by Tab and never activated`, async ({ mount, page }) => {
        let clicks = 0;
        const component = await mount(
          <div>
            <button>Before</button>
            <Button
              {...{ [state]: true }}
              onClick={() => {
                clicks += 1;
              }}
            >
              Save
            </Button>
            <button
              onClick={() => {
                clicks += 100;
              }}
            >
              After
            </button>
          </div>
        );
        const button = component.getByRole('button', { name: 'Save' });
        const after = component.getByRole('button', { name: 'After' });
        await expect(button).toBeDisabled();
        await expect(button).toHaveAttribute('aria-disabled', 'true');
        if (state === 'loading') await expect(button).toHaveAttribute('aria-busy', 'true');
        else await expect(button).not.toHaveAttribute('aria-busy');

        await component.getByRole('button', { name: 'Before' }).focus();
        await page.keyboard.press('Tab');
        await expect(after).toBeFocused();

        const box = (await button.boundingBox())!;
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await button.evaluate((element: HTMLElement) => element.click());
        // Handlers run asynchronously in the test; the known click proves the others would have been seen.
        await after.click();
        await expect.poll(() => clicks).toBe(100);
      });
    }
  });

  test.describe('Disabled fieldset', () => {
    test('should look disabled inside a disabled fieldset', async ({ mount }) => {
      const component = await mount(
        <div>
          <Button disabled>Reference</Button>
          <fieldset disabled>
            <Button>Inherited</Button>
          </fieldset>
        </div>
      );
      const readStyles = (name: string) =>
        component.getByRole('button', { name }).evaluate((element) => {
          const { opacity, cursor, pointerEvents } = getComputedStyle(element);
          return { opacity, cursor, pointerEvents };
        });

      await expect(component.getByRole('button', { name: 'Inherited' })).toBeDisabled();
      expect(await readStyles('Inherited')).toEqual(await readStyles('Reference'));
      expect((await readStyles('Inherited')).opacity).not.toBe('1');
    });

    test('should keep the loading appearance distinct from the disabled one', async ({ mount }) => {
      const component = await mount(
        <div style={{ '--lufa-semantic-interactive-opacity-loading': '0.61' } as React.CSSProperties}>
          <Button loading>Saving</Button>
        </div>
      );
      await expect(component.getByRole('button')).toHaveCSS('opacity', '0.61');
    });
  });

  // ============================================
  // TEST SUITE: Motion
  // ============================================

  test.describe('Motion', () => {
    test('should only animate the properties its states change', async ({ mount }) => {
      const component = await mount(<Button>Save</Button>);
      await expect(component).toHaveCSS(
        'transition-property',
        'background-color, border-color, color, box-shadow, text-shadow, opacity'
      );
      await expect(component).not.toHaveCSS('transition-duration', '0s');
    });

    test('should spin the loader by default', async ({ mount }) => {
      const component = await mount(<Button loading>Saving</Button>);
      await expect(component.locator('svg')).toHaveCSS('animation-duration', '1s');
    });

    test('should stop all motion but keep loading perceivable with reduced motion', async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const component = await mount(
        <div>
          <Button>Save</Button>
          <Button loading>Saving</Button>
        </div>
      );
      const idle = component.getByRole('button', { name: 'Save' });
      const loading = component.getByRole('button', { name: 'Saving' });

      await expect(idle).toHaveCSS('transition-property', 'none');
      await expect(loading).toHaveCSS('transition-property', 'none');
      await expect(loading.locator('svg')).toHaveCSS('animation-name', 'none');

      await expect(loading.locator('svg')).toBeVisible();
      await expect(loading).toHaveAttribute('aria-busy', 'true');
      const readOpacity = (element: Element) => Number(getComputedStyle(element).opacity);
      expect(await loading.evaluate(readOpacity)).toBeLessThan(await idle.evaluate(readOpacity));
    });
  });

  // ============================================
  // TEST SUITE: Disabled state on non-button elements
  // ============================================

  test.describe('Disabled state on non-button elements', () => {
    const harnesses = [
      { label: 'anchor', Harness: 'anchor' },
      { label: 'router component', Harness: 'router' },
    ] as const;
    const states = [
      { label: 'disabled', props: { disabled: true } },
      { label: 'loading', props: { loading: true } },
      { label: 'disabled with consumer overrides', props: { disabled: true, override: true } },
    ] as const;

    for (const { label, Harness } of harnesses) {
      for (const state of states) {
        test(`should not activate a ${label} when ${state.label}`, async ({ mount, page }) => {
          const component = await mount(
            Harness === 'anchor' ? <AnchorButtonHarness {...state.props} /> : <RouterButtonHarness {...state.props} />
          );
          const button = component.getByRole('link', { name: 'Continue' });
          const initialUrl = page.url();

          await expect(button).toHaveAttribute('aria-disabled', 'true');

          const box = (await button.boundingBox())!;
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await button.evaluate((element: HTMLElement) => element.click());
          await button.evaluate((element: HTMLElement) => element.focus());
          await page.keyboard.press('Enter');

          await expect(component.getByTestId('activations')).toHaveText('0');
          expect(page.url()).toBe(initialUrl);
        });
      }

      test(`should remove a disabled ${label} from the tab order`, async ({ mount, page }) => {
        const component = await mount(
          Harness === 'anchor' ? <AnchorButtonHarness disabled /> : <RouterButtonHarness disabled />
        );
        await component.getByRole('button', { name: 'Before' }).focus();
        await page.keyboard.press('Tab');
        await expect(component.getByRole('link', { name: 'Continue' })).not.toBeFocused();
      });

      test(`should activate an enabled ${label} once per click`, async ({ mount, page }) => {
        const component = await mount(Harness === 'anchor' ? <AnchorButtonHarness /> : <RouterButtonHarness />);
        const button = component.getByRole('link', { name: 'Continue' });

        await expect(button).not.toHaveAttribute('aria-disabled');
        await button.click();
        await expect(component.getByTestId('activations')).toHaveText('1');
        await expect(page).toHaveURL(Harness === 'anchor' ? /#destination$/ : /#routed$/);
      });
    }

    test('should not expose a destination on a disabled anchor', async ({ mount }) => {
      const component = await mount(<AnchorButtonHarness disabled />);
      await expect(component.getByRole('link', { name: 'Continue' })).not.toHaveAttribute('href');
    });

    test('should not open a disabled router component in a new tab on middle click', async ({ mount, page }) => {
      const component = await mount(<RouterButtonHarness disabled override />);
      const popups: string[] = [];
      page.context().on('page', (popup) => popups.push(popup.url()));

      const box = (await component.getByRole('link', { name: 'Continue' }).boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'middle' });

      // A new tab opens asynchronously; opening a known one afterwards proves the first would have been seen.
      const known = await page.context().newPage();
      await known.close();
      expect(popups).toHaveLength(1);
    });

    test('should not leak button-only attributes to an enabled router component', async ({ mount }) => {
      const component = await mount(<RouterButtonHarness />);
      const link = component.getByRole('link', { name: 'Continue' });
      await expect(link).not.toHaveAttribute('type');
      await expect(link).not.toHaveAttribute('disabled');
      await expect(link).not.toHaveAttribute('tabindex');
    });

    test('should forward an explicit native type to a custom component', async ({ mount }) => {
      const component = await mount(<CustomSubmitHarness />);
      await expect(component.getByRole('button', { name: 'Send' })).toHaveAttribute('type', 'submit');
      await component.getByRole('button', { name: 'Send' }).click();
      await expect(component.getByTestId('submissions')).toHaveText('1');
    });

    test('should disable a custom button component', async ({ mount }) => {
      const component = await mount(<CustomSubmitHarness disabled />);
      const button = component.getByRole('button', { name: 'Send' });
      await expect(button).toBeDisabled();
      await expect(button).toHaveAttribute('disabled');
      await button.evaluate((element: HTMLElement) => element.click());
      await expect(component.getByTestId('submissions')).toHaveText('0');
    });
  });

  // ============================================
  // TEST SUITE: Visual Regression
  // ============================================

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const types = ['solid', 'outline', 'ghost'] as const;
      const variants = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'neutral'] as const;
      const sizes = ['sm', 'md', 'lg'] as const;
      const radiusValues = ['none', 'sm', 'base', 'md', 'full'] as const;

      const component = await mount(
        <div
          style={{
            padding: '32px',
            background: 'var(--lufa-semantic-ui-background-page)',
            width: '1200px',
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
            Button Component - All Variants
          </h1>

          {/* Section 1: Type + Variant Matrix */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Type + Variant Matrix
            </h2>
            {types.map((type) => (
              <div key={type} style={{ marginBottom: '20px' }}>
                <h3
                  style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-secondary)',
                    marginBottom: '12px',
                  }}
                >
                  Type: {type}
                </h3>
                <div
                  style={{
                    display: 'flex',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  {variants.map((variant) => (
                    <Button key={variant} appearance={type} variant={variant}>
                      {variant}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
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
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              {sizes.map((size) => (
                <Button key={size} size={size}>
                  Size {size}
                </Button>
              ))}
            </div>
          </section>

          {/* Section 3: Radius */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Border Radius
            </h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {radiusValues.map((radius) => (
                <Button key={radius} radius={radius}>
                  {radius}
                </Button>
              ))}
            </div>
          </section>

          {/* Section 4: Icons */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              With Icons
            </h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Button iconLeft="check">Icon Left</Button>
              <Button iconRight="arrow-right">Icon Right</Button>
              <Button iconLeft="check" iconRight="arrow-right">
                Both Icons
              </Button>
              <Button iconLeft="search" aria-label="Search" />
            </div>
          </section>

          {/* Section 5: States */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              States
            </h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Button>Normal</Button>
              <Button disabled>Disabled</Button>
              <Button loading>Loading</Button>
            </div>
          </section>

          {/* Section 6: Full Width */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Full Width
            </h2>
            <Button fullWidth>Full Width Button</Button>
          </section>

          {/* Section 7: As Anchor */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Polymorphic (as anchor)
            </h2>
            <div style={{ display: 'flex', gap: '12px' }}>
              <Button as="a" href="#link">
                Button as Link
              </Button>
              <Button as="a" href="#link" appearance="outline">
                Outline Link
              </Button>
            </div>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('button-all-variants.png');
    });
  });
});

test.describe('Button contrast in the default theme', () => {
  const types = ['solid', 'outline', 'ghost'] as const;
  const variants = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'neutral'] as const;

  types.forEach((type) => {
    test(`should pass axe in every mode for ${type} buttons`, async ({ mount, page }) => {
      await mount(
        <div>
          {variants.map((variant) => (
            <Button key={variant} type={type} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
      );
      await expectAccessibleInEveryMode(page);
    });

    THEME_MODES.forEach((mode) => {
      test(`should keep ${type} labels readable and states distinct in ${mode} mode`, async ({ mount, page }) => {
        await setThemeMode(page, mode);
        const component = await mount(
          <div>
            {variants.map((variant) => (
              <Button key={variant} type={type} variant={variant}>
                {variant}
              </Button>
            ))}
          </div>
        );
        const paint = (name: string) =>
          component.getByRole('button', { name }).evaluate((element) => {
            const { backgroundColor, color } = getComputedStyle(element);
            return `${backgroundColor} ${color}`;
          });

        for (const variant of variants) {
          const button = component.getByRole('button', { name: variant });
          const rest = await paint(variant);
          await button.hover();
          const hover = await paint(variant);
          expect.soft(await paintedContrast(button, 'color', 'own'), `${variant} hover`).toBeGreaterThanOrEqual(4.5);
          await page.mouse.down();
          const active = await paint(variant);
          expect.soft(await paintedContrast(button, 'color', 'own'), `${variant} active`).toBeGreaterThanOrEqual(4.5);
          await page.mouse.up();
          await page.mouse.move(0, 0);
          expect.soft(new Set([rest, hover, active]).size, `${variant} distinct states`).toBe(3);
        }
      });
    });
  });

  THEME_MODES.forEach((mode) => {
    test(`should show the focus ring and outline borders in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div>
          {variants.map((variant) => (
            <Button key={variant} type="outline" variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
      );
      for (const variant of variants) {
        const button = component.getByRole('button', { name: variant });
        const border = await paintedContrast(button, 'border-top-color', 'surrounding');
        expect.soft(border, `${variant} border`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      await page.keyboard.press('Tab');
      const focused = component.getByRole('button', { name: 'primary' });
      await expect(focused).toBeFocused();
      await expect(focused).toHaveCSS('outline-style', 'solid');
      expect(await paintedContrast(focused, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    });
  });
});
