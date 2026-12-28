/**
 * The bundled themes on real components, in the browser cascade. The expected values are read from
 * the theme files, so a theme that changes its shape does not need a change here. Every declaration
 * is checked against the base tokens in `themes/scripts/themes.test.ts`; this spec covers what only
 * a browser can tell.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Button, Card, Checkbox, Input, Text, Textarea } from '@grasdouble/lufa_design-system';

import type { ThemeMode } from '../support/contrast';
import { parseThemeCSSContent } from '../../../cli/src/utils/parse-css';
import { legibleDisabledContrast } from '../../../cli/src/utils/wcag';
import { drawn, SIZES } from '../support/choice';
import { paintedContrast, THEME_MODES } from '../support/contrast';
import { expectStyle, token } from '../support/styles';

type Page = ReturnType<MountResult['page']>;

const THEMES_DIR = resolve(__dirname, '../../../themes/src');
const THEMES = readdirSync(THEMES_DIR)
  .filter((file) => file.endsWith('.css'))
  .map((file) => ({ name: file.replace('.css', ''), css: readFileSync(resolve(THEMES_DIR, file), 'utf8') }));

const setTheme = (page: Page, theme: string, mode: ThemeMode) =>
  page.evaluate(
    (attributes) => {
      for (const [name, value] of Object.entries(attributes)) document.documentElement.setAttribute(name, value);
    },
    { 'data-theme': theme, 'data-mode': mode }
  );

/** The value a theme file declares for a token, or the base token when the theme leaves it alone. */
const themed = (css: string, name: string): string =>
  parseThemeCSSContent(css)
    .get('light')!
    .find((property) => property.name === `--lufa-${name}`)?.value ?? token(name);

test.beforeEach(({ page }) => page.addStyleTag({ content: THEMES.map(({ css }) => css).join('\n') }));

test.describe('Bundled themes', () => {
  for (const { name, css } of THEMES) {
    test(`${name} gives components its shape, motion, shadow and fonts in every mode`, async ({ mount, page }) => {
      const component = await mount(
        <div>
          <Button data-testid="button">Default</Button>
          <Button data-testid="button sm" radius="sm">
            Small
          </Button>
          <Button data-testid="button md" radius="md">
            Medium
          </Button>
          <Card data-testid="card sm" shadow="sm" />
          <Card data-testid="card md" shadow="md" />
          <Card data-testid="card lg" shadow="lg" />
          <Text data-testid="heading" variant="h2">
            Heading
          </Text>
          <Text data-testid="body">Body</Text>
        </div>
      );
      const styles = {
        button: {
          'border-radius': themed(css, 'semantic-ui-border-radius-default'),
          'transition-duration': themed(css, 'semantic-ui-transition-duration-fast'),
          'transition-timing-function': themed(css, 'semantic-ui-transition-timing-function-default'),
        },
        'button sm': { 'border-radius': themed(css, 'semantic-ui-border-radius-small') },
        'button md': { 'border-radius': themed(css, 'semantic-ui-border-radius-medium') },
        'card sm': { 'box-shadow': themed(css, 'semantic-ui-shadow-small') },
        'card md': { 'box-shadow': themed(css, 'semantic-ui-shadow-medium') },
        'card lg': { 'box-shadow': themed(css, 'semantic-ui-shadow-large') },
        heading: { 'font-family': themed(css, 'core-typography-heading-font-family') },
        body: { 'font-family': themed(css, 'core-typography-body-font-family') },
      };
      for (const mode of THEME_MODES) {
        await setTheme(page, name, mode);
        for (const [id, declarations] of Object.entries(styles)) {
          await test.step(`${id} in ${mode} mode`, () => expectStyle(component.getByTestId(id), declarations));
        }
      }
    });
  }

  test('a nested theme replaces the outer one, and an empty theme restores the default', async ({ mount, page }) => {
    await setTheme(page, 'ocean', 'dark');
    const component = await mount(
      <div>
        <Button>Outer</Button>
        <div data-theme="matrix" data-mode="light">
          <Button>Nested</Button>
          <div data-theme="" data-mode="light">
            <Button>Reset</Button>
          </div>
        </div>
      </div>
    );
    await expect(component.getByRole('button', { name: 'Outer' })).toHaveCSS('border-radius', '16px');
    await expect(component.getByRole('button', { name: 'Nested' })).toHaveCSS('border-radius', '0px');
    await expect(component.getByRole('button', { name: 'Reset' })).toHaveCSS('border-radius', '8px');
  });

  for (const name of ['', ...THEMES.map((theme) => theme.name)]) {
    test(`${name || 'default'} keeps the value of a disabled Input legible`, async ({ mount, page }) => {
      const component = await mount(
        <div>
          <Input aria-label="Plan" disabled defaultValue="Read only plan" />
        </div>
      );
      for (const mode of THEME_MODES) {
        await setTheme(page, name, mode);
        expect
          .soft(await paintedContrast(component.getByRole('textbox'), 'color', 'own'), mode)
          .toBeGreaterThanOrEqual(legibleDisabledContrast(mode));
      }
    });
  }

  test('a checkbox keeps straight sides, so it never looks like a radio', async ({ mount, page }) => {
    const component = await mount(
      <div>
        {SIZES.map((size) => (
          <Checkbox key={size} size={size} aria-label={size} />
        ))}
      </div>
    );
    for (const { name } of THEMES) {
      for (const mode of THEME_MODES) {
        await setTheme(page, name, mode);
        for (const size of SIZES) {
          const straight = await drawn(component.getByRole('checkbox', { name: size })).evaluate((box) => {
            const side = box.getBoundingClientRect().width;
            return (side - 2 * parseFloat(getComputedStyle(box).borderTopLeftRadius)) / side;
          });
          expect.soft(straight, `${name} ${mode} ${size}`).toBeGreaterThanOrEqual(0.5);
        }
      }
    }
  });

  test('a tall Textarea keeps its text inside its rounded corners', async ({ mount, page }) => {
    const component = await mount(
      <div>
        {SIZES.map((size) => (
          <Textarea key={size} size={size} aria-label={size} rows={12} />
        ))}
      </div>
    );
    for (const { name } of THEMES) {
      for (const mode of THEME_MODES) {
        await setTheme(page, name, mode);
        for (const size of SIZES) {
          // How far the corner of the text area sits outside the curve of the border.
          const overlap = await component.getByRole('textbox', { name: size }).evaluate((element) => {
            const style = getComputedStyle(element);
            const { width, height } = element.getBoundingClientRect();
            const radius = Math.min(parseFloat(style.borderTopLeftRadius), width / 2, height / 2);
            const x = radius - parseFloat(style.borderLeftWidth) - parseFloat(style.paddingLeft);
            const y = radius - parseFloat(style.borderTopWidth) - parseFloat(style.paddingTop);
            return x > 0 && y > 0 ? Math.hypot(x, y) - radius : 0;
          });
          expect.soft(overlap, `${name} ${mode} ${size}`).toBeLessThanOrEqual(0);
        }
      }
    }
  });
});
