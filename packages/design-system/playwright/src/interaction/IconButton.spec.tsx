/**
 * IconButton draws a Button, whose own spec covers the colors, the states and the activation of
 * every variant. This spec covers what IconButton adds: its name, its shape and its defaults.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { IconButtonProps } from '@grasdouble/lufa_design-system';
import { IconButton } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';
import { IconButtonFormHarness } from './IconButton.harness';

const SIZES = ['sm', 'md', 'lg'] as const;
const VARIANTS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'neutral'] as const;
const APPEARANCES = ['ghost', 'outline', 'solid'] as const;

type OwnProps = Pick<IconButtonProps, 'appearance' | 'variant' | 'size' | 'radius'>;

const CASES: PropCase<OwnProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      'background-color': 'transparent',
      color: token('semantic-ui-text-secondary'),
      'border-style': 'none',
      'border-radius': token('semantic-ui-border-radius-default'),
    },
  },
  {
    id: 'solid danger',
    props: { appearance: 'solid', variant: 'danger' },
    styles: { 'background-color': token('component-button-type-solid-variant-destructive-background-default') },
  },
  { id: 'round', props: { radius: 'full' }, styles: { 'border-radius': token('semantic-ui-border-radius-full') } },
  ...casesFor<OwnProps>()('size', { sm: 'sm', md: 'md', lg: 'lg' }, (size) => ({
    width: token(`semantic-ui-height-${size}`),
    height: token(`semantic-ui-height-${size}`),
    padding: '0px',
  })),
];

test.describe('IconButton', () => {
  test('should be named by its label, which it does not show', async ({ mount }) => {
    const component = await mount(
      <div>
        <IconButton icon="trash" label="Delete invoice 42" />
      </div>
    );
    await expect(component.getByRole('button')).toHaveAccessibleName('Delete invoice 42');
    await expect(component.getByRole('button')).toHaveText('');
    await expect(component.locator('[aria-hidden="true"] > svg')).toHaveCount(1);
  });

  test('should apply its defaults, sizes, colors and radius', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <IconButton key={id} icon="star" label={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  for (const as of ['button', 'a'] as const) {
    test(`should stay square with a centered icon as <${as}>, also in a narrow row`, async ({ mount }) => {
      const component = await mount(
        <div style={{ display: 'flex', width: '60px' }}>
          {APPEARANCES.flatMap((appearance) =>
            SIZES.map((size) => (
              <IconButton
                key={`${appearance} ${size}`}
                as={as}
                icon="star"
                label={`${appearance} ${size}`}
                appearance={appearance}
                size={size}
              />
            ))
          )}
        </div>
      );
      const shapes = await component.locator('[aria-label]').evaluateAll((buttons) =>
        buttons.map((button) => {
          const box = button.getBoundingClientRect();
          const icon = button.querySelector('svg')!.getBoundingClientRect();
          return {
            name: button.getAttribute('aria-label'),
            square: Math.abs(box.width - box.height) < 0.5,
            large: box.width >= 24,
            centered:
              Math.abs(icon.x + icon.width / 2 - (box.x + box.width / 2)) < 0.6 &&
              Math.abs(icon.y + icon.height / 2 - (box.y + box.height / 2)) < 0.6,
          };
        })
      );
      expect(shapes).toHaveLength(9);
      expect(shapes.filter(({ square, large, centered }) => !square || !large || !centered)).toEqual([]);
    });
  }

  test('should render a link with the name of its label', async ({ mount }) => {
    const component = await mount(
      <div>
        <IconButton as="a" href="#settings" icon="settings" label="Settings" />
      </div>
    );
    await expect(component.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '#settings');
  });

  test('should keep its name while loading, replace its icon and not be activated', async ({ mount }) => {
    let clicks = 0;
    const component = await mount(
      <div>
        <IconButton icon="save" label="Save" loading onClick={() => (clicks += 1)} />
      </div>
    );
    const button = component.getByRole('button');
    await expect(button).toHaveAccessibleName('Save');
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(button).toBeDisabled();
    await expect(button.locator('svg')).toHaveCount(1);
    await expect(button.locator('svg')).toHaveCSS('animation-duration', '1s');
    await button.evaluate((element: HTMLElement) => element.click());
    expect(clicks).toBe(0);
  });

  test('should submit a form only with type="submit", and give its element to the ref', async ({ mount }) => {
    const component = await mount(<IconButtonFormHarness />);
    await component.getByRole('button').click();
    await expect(component.getByTestId('clicked')).toHaveText('the ref element');
    await expect(component.getByTestId('submissions')).toHaveText('0');
    await component.update(<IconButtonFormHarness type="submit" />);
    await component.getByRole('button').click();
    await expect(component.getByTestId('submissions')).toHaveText('1');
  });
});

test.describe('IconButton contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        {VARIANTS.map((variant) => (
          <IconButton key={variant} icon="star" label={variant} variant={variant} />
        ))}
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show the icon of every appearance and variant in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)' }}>
          {APPEARANCES.flatMap((appearance) =>
            VARIANTS.map((variant) => (
              <IconButton
                key={`${appearance} ${variant}`}
                icon="star"
                label={`${appearance} ${variant}`}
                appearance={appearance}
                variant={variant}
              />
            ))
          )}
        </div>
      );
      for (const button of await component.getByRole('button').all()) {
        const contrast = await paintedContrast(button, 'color', 'own');
        expect
          .soft(contrast, (await button.getAttribute('aria-label')) ?? undefined)
          .toBeGreaterThanOrEqual(UI_CONTRAST);
      }
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(
      <div
        style={{
          display: 'grid',
          gap: '16px',
          padding: '32px',
          width: '600px',
          backgroundColor: 'var(--lufa-semantic-ui-background-page)',
        }}
      >
        {APPEARANCES.map((appearance) => (
          <div key={appearance} style={{ display: 'flex', gap: '16px' }}>
            {VARIANTS.map((variant) => (
              <IconButton key={variant} icon="star" label={variant} appearance={appearance} variant={variant} />
            ))}
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {SIZES.map((size) => (
            <IconButton key={size} icon="settings" label={size} appearance="outline" size={size} />
          ))}
          <IconButton icon="settings" label="Round" appearance="outline" radius="full" />
          <IconButton icon="settings" label="Disabled" appearance="outline" disabled />
          <IconButton icon="settings" label="Loading" appearance="outline" loading />
        </div>
      </div>
    );
    await expect(component).toHaveScreenshot('icon-button-all-variants.png');
  });
});
