import { expect, test } from '@playwright/experimental-ct-react';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { failOnReactErrors, renderOnServer, tabKey } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import {
  BreadcrumbHarness,
  BreadcrumbHydrationHarness,
  BreadcrumbPropsHarness,
  BreadcrumbVariantsHarness,
  ContrastHarness,
  CurrentLinkHarness,
  DirectionsHarness,
  HiddenItemHarness,
  LongLabelHarness,
} from './Breadcrumb.harness';

/** The horizontal direction in which each visible separator points: 1 for right, -1 for left. */
const readSeparators = (element: Element) =>
  [...element.querySelectorAll('li > [aria-hidden="true"]')]
    .filter((separator) => getComputedStyle(separator).display !== 'none')
    .map((separator) => new DOMMatrix(getComputedStyle(separator).transform).a);

failOnReactErrors();

test.describe('Breadcrumb semantics', () => {
  for (const strict of [false, true]) {
    test(`should expose a named list of links that ends with the current page${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      await mount(<BreadcrumbHarness strict={strict} />);
      const nav = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
      await expect(nav).toMatchAriaSnapshot(`
        - navigation "Breadcrumb":
          - list:
            - listitem:
              - link "Home"
            - listitem:
              - link "Invoices"
            - listitem: Invoice 42
      `);
      await expect(nav.locator('ol')).toHaveCount(1);
      await expect(nav.locator('[aria-current]')).toHaveCount(1);
      await expect(nav.getByText('Invoice 42')).toHaveAttribute('aria-current', 'page');
    });
  }

  test('should take its name from the consumer', async ({ mount, page }) => {
    await mount(<BreadcrumbHarness aria-label="Fil d’Ariane" />);
    await expect(page.getByRole('navigation')).toHaveAccessibleName('Fil d’Ariane');
  });

  test('should keep the current page a link when it has a destination', async ({ mount }) => {
    const component = await mount(<CurrentLinkHarness />);
    for (const name of ['Native', 'Router']) {
      const nav = component.getByRole('navigation', { name });
      await expect(nav.getByRole('link', { name: 'Here' })).toHaveAttribute('aria-current', 'page');
      await expect(nav.getByRole('link', { name: 'Here' })).toHaveAttribute('href', '#here');
      await expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
    }
  });

  test('should hydrate its server markup without repair', async ({ mount }) => {
    const serverHtml = renderOnServer(
      `h(ds.Breadcrumb, null, h(ds.BreadcrumbItem, { href: '/' }, 'Home'), h(ds.BreadcrumbItem, { current: true }, 'Invoice 42'))`
    );
    expect(serverHtml).toContain('href="/"');
    const component = await mount(<BreadcrumbHydrationHarness serverHtml={serverHtml} />);
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
  });
});

test.describe('Breadcrumb links', () => {
  test('should follow native and router links, with the pointer and the keyboard', async ({
    mount,
    page,
    browserName,
  }) => {
    await mount(<BreadcrumbHarness />);
    const hash = () => page.evaluate(() => window.location.hash);
    await page.getByRole('link', { name: 'Home' }).click();
    await expect.poll(hash).toBe('#home');
    await page.getByRole('link', { name: 'Invoices' }).click();
    // The router handled the click itself.
    await expect.poll(hash).toBe('#routed-invoices');

    await page.getByRole('link', { name: 'Home' }).focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.getByRole('link', { name: 'Invoices' })).toBeFocused();
    await page.keyboard.press(`Shift+${tabKey(browserName)}`);
    await page.keyboard.press('Enter');
    await expect.poll(hash).toBe('#home');
  });

  test('should give refs and native props to the links, and the class name and style to the items', async ({
    mount,
  }) => {
    const component = await mount(<BreadcrumbPropsHarness />);
    await component.getByRole('button', { name: 'Read refs' }).click();
    await expect(component.getByTestId('refs')).toHaveText('nav native router');
    await expect(component.getByTestId('nav')).toHaveAttribute('id', 'trail');
    await expect(component.getByTestId('nav')).toHaveClass(/consumer/);
    await expect(component.getByTestId('text')).toHaveText('Invoice 42');
    const item = component.getByRole('listitem').first();
    await expect(item).toHaveClass(/first/);
    await expect(item).toHaveCSS('order', '2');
    await expect(component.getByTestId('native')).not.toHaveClass(/first/);
  });

  test('should hide an item together with its separator', async ({ mount }) => {
    const component = await mount(<HiddenItemHarness />);
    await expect(component.getByRole('listitem')).toHaveCount(2);
    await expect(component.locator('li > [aria-hidden="true"]:visible')).toHaveCount(1);
  });
});

test.describe('Breadcrumb layout', () => {
  test('should point its separators in the reading direction, of the page or its own', async ({ mount }) => {
    const component = await mount(<DirectionsHarness />);
    const directions = async (name: string) =>
      component.getByRole('navigation', { name, exact: true }).evaluate(readSeparators);
    // None before the first item.
    expect(await directions('Left to right')).toEqual([1, 1]);
    expect(await directions('Right to left')).toEqual([-1, -1]);
    expect(await directions('Left to right inside')).toEqual([1, 1]);
    expect(await directions('Own direction')).toEqual([-1, -1]);
  });

  test('should keep :dir() alone in its rules, which a browser that does not know it then ignores', async ({
    mount,
    page,
  }) => {
    await mount(<BreadcrumbHarness />);
    // A list of selectors with one unknown is dropped as a whole, and the minifier can merge rules into a list.
    const lists = await page.evaluate(() =>
      [...document.styleSheets]
        .flatMap((sheet) => [...sheet.cssRules])
        .filter((rule) => rule instanceof CSSStyleRule)
        .map(({ selectorText }) => selectorText.split(','))
        .filter((selectors) => selectors.some((selector) => selector.includes(':dir(')))
    );
    expect(lists.length).toBeGreaterThan(0);
    expect(lists.flat().filter((selector) => !selector.includes(':dir('))).toEqual([]);
  });

  test('should wrap without overflow at 320px, also with a long unbroken label', async ({ mount, page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const component = await mount(<LongLabelHarness />);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    for (const item of await component.getByRole('listitem').all()) {
      const { x, width } = (await item.boundingBox())!;
      expect(x + width).toBeLessThanOrEqual(320);
    }
  });

  test('should give every link a target of at least 24px', async ({ mount }) => {
    const component = await mount(<BreadcrumbHarness />);
    for (const link of await component.getByRole('link').all()) {
      const { width, height } = (await link.boundingBox())!;
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
  });

  test('should set the current page apart from the links', async ({ mount }) => {
    const component = await mount(<BreadcrumbHarness />);
    await expectStyle(component.getByRole('link', { name: 'Home' }), {
      color: token('semantic-interactive-link-default'),
    });
    await expectStyle(component.getByText('Invoice 42'), { color: token('semantic-ui-text-secondary') });
  });
});

test.describe('Breadcrumb contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(<ContrastHarness />);
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show separators and the focus ring in ${mode} mode`, async ({ mount, page, browserName }) => {
      await setThemeMode(page, mode);
      const component = await mount(<ContrastHarness />);
      const separator = component.locator('li > [aria-hidden="true"]:visible').first();
      expect(await paintedContrast(separator, 'color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
      await page.keyboard.press(tabKey(browserName));
      const link = component.getByRole('link', { name: 'Home' }).first();
      await expect(link).toBeFocused();
      await expect(link).toHaveCSS('outline-style', 'solid');
      expect(await paintedContrast(link, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(<BreadcrumbVariantsHarness />);
    await expect(component).toHaveScreenshot('breadcrumb-all-variants.png');
  });
});
