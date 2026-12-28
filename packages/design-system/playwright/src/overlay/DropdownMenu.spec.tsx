import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
} from '../support/contrast';
import { failOnReactErrors, isOpen, press, tabKey } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import {
  LateItemsHarness,
  LinkMenuHarness,
  MenuHarness,
  MenuToModalHarness,
  MenuVariantsHarness,
  StubbornMenuHarness,
  TypeaheadHarness,
} from './DropdownMenu.harness';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

const item = (component: Locator, name: string) => component.getByRole('menuitem', { name });
const trigger = (component: Locator) => component.getByRole('button', { name: 'Actions' });
const settle = (page: Page) => page.waitForTimeout(150);

failOnReactErrors();

test.describe('DropdownMenu structure', () => {
  test('should expose a menu named by its trigger, with its items, group and separator', async ({ mount }) => {
    const component = await mount(<MenuHarness />);
    await expect(trigger(component)).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger(component)).toHaveAttribute('aria-expanded', 'false');
    await trigger(component).click();
    const menu = component.getByRole('menu', { name: 'Actions' });
    expect(await isOpen(menu)).toBe(true);
    await expect(trigger(component)).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger(component)).toHaveAttribute('aria-controls', (await menu.getAttribute('id'))!);
    await expect(menu).toMatchAriaSnapshot(`
      - menu "Actions":
        - menuitem "Download"
        - menuitem "Duplicate"
        - menuitem "Rename" [disabled]
        - separator
        - group "Danger zone":
          - menuitem "Delete"
    `);
    await expect(menu.getByText('Danger zone')).toBeVisible();
    // One item has the focus, and Tab does not go through the others.
    await expect(menu.locator('[role="menuitem"]:not([tabindex="-1"])')).toHaveCount(0);
  });
});

test.describe('DropdownMenu keyboard', () => {
  /** Key pressed on the trigger, and the item that receives the focus. */
  const openings = [
    ['Enter', 'Download'],
    ['Space', 'Download'],
    ['ArrowDown', 'Download'],
    ['ArrowUp', 'Delete'],
  ] as const;
  for (const strict of [false, true]) {
    for (const [key, first] of openings) {
      test(`should open with ${key} on ${first}${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
        const component = await mount(<MenuHarness strict={strict} />);
        await press(page, trigger(component), key);
        await expect(item(component, first)).toBeFocused();
        await settle(page);
        await expect(component.getByTestId('log')).toHaveText('open:trigger');
      });
    }
  }

  test('should start from the first item again after it was opened with ArrowUp', async ({ mount, page }) => {
    const component = await mount(<MenuHarness />);
    await press(page, trigger(component), 'ArrowUp');
    await expect(item(component, 'Delete')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(component.getByRole('menu')).toHaveCount(0);
    await press(page, trigger(component), 'Enter');
    await expect(item(component, 'Download')).toBeFocused();
  });

  /** The item with the focus, a key, and the item that receives the focus. */
  const moves = [
    ['Download', 'ArrowDown', 'Duplicate'],
    ['Duplicate', 'ArrowDown', 'Rename'],
    ['Rename', 'ArrowDown', 'Delete'],
    ['Delete', 'ArrowDown', 'Download'],
    ['Download', 'ArrowUp', 'Delete'],
    ['Delete', 'ArrowUp', 'Rename'],
    ['Delete', 'Home', 'Download'],
    ['Download', 'End', 'Delete'],
    ['Download', 'ArrowRight', 'Download'],
    ['Download', 'Control+ArrowDown', 'Download'],
  ] as const;
  test('should move with the arrows, Home and End, through disabled items and around the ends', async ({
    mount,
    page,
  }) => {
    const component = await mount(<MenuHarness defaultOpen />);
    for (const [from, key, to] of moves) {
      await test.step(`${key} on ${from}`, async () => {
        await item(component, from).focus();
        await page.keyboard.press(key);
        await expect(item(component, to)).toBeFocused();
      });
    }
  });

  test('should search by first letters, and go through the items of a repeated letter', async ({ mount, page }) => {
    // It waits for the end of each search.
    test.slow();
    const component = await mount(<TypeaheadHarness />);
    const type = async (keys: string, name: string) => {
      await page.keyboard.type(keys);
      await expect(item(component, name), `after "${keys}"`).toBeFocused();
      // Starts a new search.
      await page.waitForTimeout(600);
    };
    await expect(item(component, 'Cat')).toBeFocused();
    await type('c', 'Camel');
    await type('c', 'Cow');
    await type('c', 'Cat');
    await type('cc', 'Cow');
    await type('ca', 'Cat');
    await type('cam', 'Camel');
    await type('D', 'Dog');
    // Playwright inserts letters that its keyboard does not have, without an event for the key.
    await component
      .getByRole('menu')
      .evaluate((menu) =>
        menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'é', bubbles: true, cancelable: true }))
      );
    await expect(item(component, 'Élan')).toBeFocused();
    await page.waitForTimeout(600);
    await type('sea', 'Sea lion');
    await type('x', 'Sea lion');
    // Hidden items are out of reach.
    await type('z', 'Sea lion');
  });

  test('should close with Escape and return the focus', async ({ mount, page }) => {
    const component = await mount(<MenuHarness />);
    await press(page, trigger(component));
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(component.getByRole('menu')).toHaveCount(0);
    await expect(trigger(component)).toBeFocused();
    await settle(page);
    await expect(component.getByTestId('log')).toHaveText('open:trigger close:dismiss');
  });

  for (const [key, next] of [
    ['Tab', 'After'],
    ['Shift+Tab', 'Before'],
  ] as const) {
    test(`should close with ${key} and go on from the trigger`, async ({ mount, page, browserName }) => {
      const component = await mount(<MenuHarness />);
      await press(page, trigger(component));
      await expect(item(component, 'Download')).toBeFocused();
      await page.keyboard.press(key.replace('Tab', tabKey(browserName)).replace('Shift+Alt', 'Alt+Shift'));
      await expect(component.getByRole('menu')).toHaveCount(0);
      await expect(component.getByRole('button', { name: next })).toBeFocused();
      await settle(page);
      await expect(component.getByTestId('log')).toHaveText('open:trigger close:dismiss');
    });
  }

  test('should focus itself while it has no item, then its items', async ({ mount, page }) => {
    const component = await mount(<LateItemsHarness />);
    await press(page, component.getByRole('button', { name: 'Recent' }));
    await expect(component.getByRole('menu')).toBeFocused();
    await component.getByRole('button', { name: 'Load' }).evaluate((element: HTMLElement) => element.click());
    await page.keyboard.press('ArrowDown');
    await expect(item(component, 'A')).toBeFocused();
    await component.getByRole('menu').focus();
    await page.keyboard.press('ArrowUp');
    await expect(item(component, 'B')).toBeFocused();
  });
});

test.describe('DropdownMenu selection', () => {
  const ways: [name: string, select: (page: Page, target: Locator) => Promise<void>][] = [
    ['a click', (_, target) => target.click()],
    ['Enter', (page, target) => press(page, target, 'Enter')],
    ['Space', (page, target) => press(page, target, 'Space')],
  ];
  for (const strict of [false, true]) {
    for (const [name, select] of ways) {
      test(`should select with ${name}, once, with the focus back on the trigger${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(<MenuHarness strict={strict} />);
        await press(page, trigger(component));
        await select(page, item(component, 'Duplicate'));
        await expect(component.getByRole('menu')).toHaveCount(0);
        await settle(page);
        await expect(component.getByTestId('log')).toHaveText('open:trigger close:select duplicate:trigger');
        await expect(trigger(component)).toBeFocused();
      });

      test(`should not activate a disabled item with ${name}${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(<MenuHarness strict={strict} />);
        await press(page, trigger(component));
        const disabled = item(component, 'Rename');
        await disabled.focus();
        await expect(disabled).toBeFocused();
        await expect(disabled).toHaveAttribute('aria-disabled', 'true');
        if (name === 'a click') await disabled.click({ force: true });
        else await select(page, disabled);
        await settle(page);
        await expect(component.getByRole('menu')).toBeVisible();
        await expect(component.getByTestId('log')).toHaveText('open:trigger');
      });
    }
  }

  test('should move the focus with the pointer, so that one item is highlighted', async ({ mount, page }) => {
    const component = await mount(<MenuHarness />);
    await press(page, trigger(component));
    await item(component, 'Delete').hover();
    await expect(item(component, 'Delete')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(item(component, 'Rename')).toBeFocused();
  });

  test('should return the focus to the trigger after a Modal opened from an item', async ({ mount, page }) => {
    const component = await mount(<MenuToModalHarness />);
    await press(page, trigger(component));
    await page.keyboard.press('Enter');
    await expect(component.getByRole('dialog')).toBeVisible();
    await expect(component.getByRole('heading')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    await expect(trigger(component)).toBeFocused();
  });

  test('should stay open when its parent refuses to close it', async ({ mount, page, browserName }) => {
    const component = await mount(<StubbornMenuHarness />);
    const menu = component.getByRole('menu');
    await expect(item(component, 'Download')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(component.getByTestId('log')).toHaveText('close:select download');
    await page.keyboard.press('Escape');
    await expect(component.getByTestId('log')).toHaveText('close:select download close:dismiss');
    await page.keyboard.press(tabKey(browserName));
    await expect(component.getByTestId('log')).toHaveText('close:select download close:dismiss close:dismiss');
    await settle(page);
    expect(await isOpen(menu)).toBe(true);
    expect(await menu.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  });
});

test.describe('DropdownMenu links', () => {
  const open = async (page: Page, component: Locator) => {
    await press(page, component.getByRole('button', { name: 'Go to' }));
    await expect(component.getByRole('menu')).toBeVisible();
  };
  const hash = (page: Page) => page.evaluate(() => window.location.hash);

  for (const [name, follow] of [
    ['Enter', (page: Page, link: Locator) => press(page, link, 'Enter')],
    ['Space', (page: Page, link: Locator) => press(page, link, 'Space')],
    ['a click', (_: Page, link: Locator) => link.click()],
  ] as const) {
    test(`should follow a link with ${name}, native or from a router`, async ({ mount, page }) => {
      const component = await mount(<LinkMenuHarness />);
      await open(page, component);
      await follow(page, item(component, 'Invoices'));
      await expect.poll(() => hash(page)).toBe('#invoices');
      await expect(component.getByRole('menu')).toHaveCount(0);
      await expect(component.getByTestId('log')).toHaveText('open:trigger close:select invoices');
      await open(page, component);
      await follow(page, item(component, 'Clients'));
      await expect.poll(() => hash(page)).toBe('#routed-clients');
      await expect(component.getByRole('menu')).toHaveCount(0);
    });
  }

  for (const [name, follow] of [
    ['a modified click', (link: Locator) => link.click({ modifiers: ['ControlOrMeta'] })],
    ['a middle click', (link: Locator) => link.click({ button: 'middle' })],
  ] as const) {
    test(`should let ${name} open a link in a new tab`, async ({ mount, page, browserName }) => {
      test.skip(
        browserName === 'webkit' && name === 'a middle click',
        'Playwright does not open a tab for this click in WebKit, even on a plain link.'
      );
      const component = await mount(<LinkMenuHarness />);
      for (const link of ['Invoices', 'Clients']) {
        if ((await component.getByRole('menu').count()) === 0) await open(page, component);
        const [tab] = await Promise.all([page.context().waitForEvent('page'), follow(item(component, link))]);
        expect(tab.url()).toContain(`#${link.toLowerCase()}`);
        await tab.close();
      }
      expect(await hash(page)).toBe('');
    });
  }

  test('should leave the middle click of a link to the browser, unless it is disabled', async ({ mount, page }) => {
    const component = await mount(<LinkMenuHarness />);
    await open(page, component);
    const isPrevented = (name: string) =>
      item(component, name).evaluate(
        (link) => !link.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true }))
      );
    expect([await isPrevented('Invoices'), await isPrevented('Clients'), await isPrevented('Archive')]).toEqual([
      false,
      false,
      true,
    ]);
    await expect(component.getByTestId('log')).toHaveText('open:trigger');
  });

  test('should let a modified Enter open a link in a new tab', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Playwright does not open a tab for this key in WebKit.');
    const component = await mount(<LinkMenuHarness />);
    await open(page, component);
    await item(component, 'Invoices').focus();
    const [tab] = await Promise.all([page.context().waitForEvent('page'), page.keyboard.press('ControlOrMeta+Enter')]);
    expect(tab.url()).toContain('#invoices');
    expect(await hash(page)).toBe('');
  });

  test('should not follow a disabled link in any way', async ({ mount, page }) => {
    const component = await mount(<LinkMenuHarness />);
    await open(page, component);
    const link = item(component, 'Archive');
    await press(page, link);
    await page.keyboard.press('Space');
    await link.click({ force: true });
    await link.click({ force: true, button: 'middle' });
    await settle(page);
    expect(await hash(page)).toBe('');
    expect(page.context().pages()).toHaveLength(1);
    await expect(component.getByTestId('log')).toHaveText('open:trigger');
    await expect(link).toBeFocused();
  });

  test('should stay open when the click handler of an item prevents the default action', async ({ mount, page }) => {
    const component = await mount(<LinkMenuHarness />);
    await open(page, component);
    await item(component, 'Kept open').click();
    await settle(page);
    await expect(component.getByRole('menu')).toBeVisible();
    await expect(component.getByTestId('log')).toHaveText('open:trigger');
  });
});

test.describe('DropdownMenu appearance', () => {
  test('should draw the states of its items', async ({ mount, page }) => {
    const component = await mount(<MenuHarness defaultOpen />);
    const ring = `${token('component-shared-focus-outline-width')} solid ${token('component-shared-focus-outline-color')}`;
    await page.keyboard.press('ArrowDown');
    await expectStyle(item(component, 'Duplicate'), {
      color: token('component-popover-text'),
      'background-color': token('semantic-interactive-background-hover'),
      outline: ring,
    });
    await expectStyle(item(component, 'Download'), { 'background-color': 'transparent', 'outline-style': 'none' });
    await expectStyle(item(component, 'Rename'), {
      color: token('semantic-ui-text-tertiary'),
      cursor: token('semantic-interactive-cursor-disabled'),
    });
    await expectStyle(item(component, 'Delete'), { color: token('semantic-ui-text-error') });
    await page.keyboard.press('End');
    await expectStyle(item(component, 'Delete'), {
      color: token('semantic-interactive-action-destructive-on'),
      'background-color': token('semantic-interactive-action-destructive-default'),
      // The ring color is hard to see on this background.
      'outline-color': token('semantic-interactive-action-destructive-on'),
    });
  });

  test('should give every item a target of at least 24px', async ({ mount }) => {
    const component = await mount(<MenuHarness defaultOpen />);
    for (const target of await component.getByRole('menuitem').all()) {
      expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    }
  });

  test('should mark the focused item in forced colors', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(<MenuHarness defaultOpen />);
    await item(component, 'Duplicate').hover();
    await expect(item(component, 'Duplicate')).toHaveCSS('outline-style', 'solid');
    await expect(item(component, 'Download')).toHaveCSS('outline-style', 'none');
  });

  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(<MenuHarness defaultOpen />);
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show readable items, focused or not, in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(<MenuHarness defaultOpen />);
      for (const name of ['Download', 'Delete']) {
        for (const focused of [name, name === 'Delete' ? 'Download' : 'Delete']) {
          await item(component, focused).focus();
          const contrast = await paintedContrast(item(component, name), 'color', 'own');
          expect.soft(contrast, `${name} with the focus on ${focused}`).toBeGreaterThanOrEqual(textContrast(mode));
        }
      }
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.setViewportSize({ width: 640, height: 420 });
    const component = await mount(<MenuVariantsHarness />);
    await component.getByRole('menu').press('End');
    await expect(page).toHaveScreenshot('dropdown-menu-all-variants.png');
  });
});
