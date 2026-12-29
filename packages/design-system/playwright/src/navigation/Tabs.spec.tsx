import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { failOnReactErrors, press, renderOnServer, tabKey } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import {
  ControlledHarness,
  DisplayHarness,
  DynamicHarness,
  HiddenListHarness,
  LoneTabHarness,
  NestedHarness,
  OptOutHarness,
  TabsHarness,
  TabsHydrationHarness,
  TabsPropsHarness,
  TabsVariantsHarness,
  ValuesHarness,
  WrappingHarness,
} from './Tabs.harness';
import { VALUES } from './Tabs.values';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const selected = (page: Page, list?: string) =>
  (list ? page.getByRole('tablist', { name: list }) : page).locator('[role="tab"][aria-selected="true"]');
const settle = (page: Page) => page.waitForTimeout(150);
/** The tabs that Tab can reach, hidden ones left out. */
const stops = (list: Locator) =>
  list
    .locator('[role="tab"]:visible')
    .evaluateAll((tabs) => (tabs as HTMLElement[]).filter(({ tabIndex }) => tabIndex >= 0).map((one) => one.innerText));

test.describe('Tabs', () => {
  failOnReactErrors();

  test.describe('semantics', () => {
    for (const strict of [false, true]) {
      test(`should link a named list of tabs to its panels${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        await mount(<TabsHarness strict={strict} />);
        const list = page.getByRole('tablist', { name: 'Account' });
        await expect(list.getByRole('tab')).toHaveText(['Profile', 'Billing', 'Team', 'Security']);
        await expect(selected(page)).toHaveText('Profile');
        await expect(tab(page, 'Team')).toHaveAttribute('aria-disabled', 'true');
        await expect(tab(page, 'Profile')).not.toHaveAttribute('aria-disabled');
        await expect(page.getByRole('tabpanel')).toHaveCount(1);
        await expect(page.getByRole('tabpanel', { name: 'Profile' })).toHaveText('Profile content');
        const links = await page.locator('[role="tab"]').evaluateAll((tabs) =>
          tabs.map((one) => {
            const panel = document.getElementById(one.getAttribute('aria-controls')!)!;
            return panel.getAttribute('aria-labelledby') === one.id && panel.getAttribute('role') === 'tabpanel';
          })
        );
        expect(links).toEqual([true, true, true, true]);
      });
    }

    test('should keep ids apart for any values, in two groups with the same ones', async ({ mount, page }) => {
      await mount(<ValuesHarness />);
      const ids = await page.locator('[role="tab"], [role="tabpanel"]').evaluateAll((all) => all.map(({ id }) => id));
      expect(ids).toHaveLength(VALUES.length * 4);
      expect(new Set(ids).size).toBe(ids.length);
      // aria-controls and aria-labelledby are lists separated by spaces.
      expect(ids.filter((id) => /\s/.test(id))).toEqual([]);
      for (const index of VALUES.keys()) {
        await tab(page, `second ${index}`).click();
        await expect(page.getByRole('tabpanel', { name: `second ${index}`, exact: true })).toHaveText(
          `second panel ${index}`
        );
      }
      await expect(page.getByRole('tabpanel', { name: 'first 0', exact: true })).toHaveText('first panel 0');
    });

    test('should give refs and native props to each element', async ({ mount, page }) => {
      const component = await mount(<TabsPropsHarness />);
      await page.getByRole('button', { name: 'Read refs' }).click();
      await expect(component.getByTestId('refs')).toHaveText('tabs tablist tab tabpanel');
      await expect(component.locator('.consumer')).toHaveCount(4);
      await expect(page.getByRole('tablist')).toHaveAccessibleName('Title');
      await expect(tab(page, 'A')).toHaveAccessibleDescription('Title');
    });

    test('should render its selection on the server and hydrate without repair', async ({ mount, page }) => {
      const serverHtml = renderOnServer(
        `h(ds.Tabs, { defaultValue: 'b' }, h(ds.TabList, { 'aria-label': 'Letters' }, h(ds.Tab, { value: 'a' }, 'A'), h(ds.Tab, { value: 'b' }, 'B')), h(ds.TabPanel, { value: 'a' }, 'First'), h(ds.TabPanel, { value: 'b' }, 'Second'))`
      );
      expect(serverHtml.match(/tabindex="0"[^>]*role="tab"|role="tab"[^>]*tabindex="0"/gi)).toHaveLength(1);
      expect(serverHtml).toMatch(/hidden=""[^>]*>First/);
      expect(serverHtml).not.toMatch(/hidden=""[^>]*>Second/);
      const component = await mount(<TabsHydrationHarness serverHtml={serverHtml} />);
      await expect(component.getByTestId('hydration-errors')).toHaveText('none');
      await expect(selected(page)).toHaveText('B');
      await expect(page.getByRole('tabpanel')).toHaveText('Second');
      expect(await stops(page.getByRole('tablist'))).toEqual(['B']);
    });
  });

  test.describe('keyboard', () => {
    /** The tab with the focus, a key, and the tab that receives the focus, from left to right. */
    const moves = [
      ['Profile', 'ArrowRight', 'Billing'],
      ['Billing', 'ArrowRight', 'Team'],
      ['Team', 'ArrowRight', 'Security'],
      ['Security', 'ArrowRight', 'Profile'],
      ['Profile', 'ArrowLeft', 'Security'],
      ['Security', 'ArrowLeft', 'Team'],
      ['Team', 'Home', 'Profile'],
      ['Billing', 'End', 'Security'],
      ['Billing', 'ArrowDown', 'Billing'],
      ['Billing', 'a', 'Billing'],
    ] as const;
    const mirror: Record<string, string> = { ArrowRight: 'ArrowLeft', ArrowLeft: 'ArrowRight' };
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`should move with the arrows, Home and End, around the ends and through disabled tabs in ${dir}`, async ({
        mount,
        page,
      }) => {
        await mount(<TabsHarness dir={dir} activation="manual" />);
        for (const [from, key, to] of moves) {
          const pressed = dir === 'rtl' ? key.replace(/Arrow(?:Right|Left)/, (arrow) => mirror[arrow]) : key;
          await test.step(`${pressed} on ${from}`, async () => {
            await tab(page, from).focus();
            await page.keyboard.press(pressed);
            await expect(tab(page, to)).toBeFocused();
          });
        }
      });
    }

    test('should leave a modified arrow to the browser', async ({ mount, page }) => {
      await mount(<TabsHarness />);
      const isPrevented = (init: Pick<KeyboardEventInit, 'altKey' | 'ctrlKey' | 'metaKey'>) =>
        tab(page, 'Profile').evaluate((element, options) => {
          element.focus();
          return !element.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true, ...options })
          );
        }, init);
      // Back in the history, on some systems.
      expect(await isPrevented({ altKey: true })).toBe(false);
      expect(await isPrevented({ metaKey: true })).toBe(false);
      expect(await isPrevented({ ctrlKey: true })).toBe(false);
      expect(await isPrevented({})).toBe(true);
    });

    for (const strict of [false, true]) {
      test(`should select as the focus moves, once, except a disabled tab${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(<TabsHarness strict={strict} />);
        await tab(page, 'Profile').focus();
        await page.keyboard.press('ArrowRight');
        await expect(selected(page)).toHaveText('Billing');
        await page.keyboard.press('ArrowRight');
        await expect(tab(page, 'Team')).toBeFocused();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Space');
        await settle(page);
        await expect(selected(page)).toHaveText('Billing');
        await page.keyboard.press('ArrowRight');
        await expect(selected(page)).toHaveText('Security');
        await expect(component.getByTestId('log')).toHaveText('click-Billing Billing click-Security Security');
      });
    }

    for (const key of ['Enter', 'Space']) {
      test(`should wait for ${key} with a manual activation`, async ({ mount, page }) => {
        const component = await mount(<TabsHarness activation="manual" />);
        await tab(page, 'Profile').focus();
        await page.keyboard.press('ArrowRight');
        await expect(tab(page, 'Billing')).toBeFocused();
        await settle(page);
        await expect(selected(page)).toHaveText('Profile');
        await page.keyboard.press(key);
        await expect(selected(page)).toHaveText('Billing');
        await expect(component.getByTestId('log')).toHaveText('click-Billing Billing');
      });
    }

    /**
     * Selected tab, tab that receives the focus, key, and what has the focus after it. As in the manual
     * example of the ARIA pattern: the selected tab is the only tab stop, also when another one has the focus.
     */
    for (const [on, reached, key, next] of [
      ['Profile', 'Billing', 'Tab', 'Profile content'],
      ['Security', 'Billing', 'Tab', 'Security'],
      ['Profile', 'Billing', 'Shift+Tab', 'Profile'],
      ['Security', 'Billing', 'Shift+Tab', 'Before'],
    ] as const) {
      test(`should go with ${key} from a tab that is not selected to "${next}"`, async ({
        mount,
        page,
        browserName,
      }) => {
        await mount(<TabsHarness activation="manual" initial={on} />);
        await tab(page, reached).focus();
        await page.keyboard.press(key.replace('Tab', tabKey(browserName)));
        expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(next);
        await expect(selected(page)).toHaveText(on);
      });
    }

    test('should go from the selected tab to its panel, its content, and out', async ({ mount, page, browserName }) => {
      await mount(<TabsHarness initial="Billing" />);
      const forward = tabKey(browserName);
      await page.getByRole('button', { name: 'Before' }).focus();
      await page.keyboard.press(forward);
      await expect(tab(page, 'Billing')).toBeFocused();
      await page.keyboard.press(forward);
      await expect(page.getByRole('tabpanel')).toBeFocused();
      await expect(page.getByRole('tabpanel')).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press(forward);
      await expect(page.getByRole('textbox')).toBeFocused();
      // The keys of the field are its own.
      await page.keyboard.type('ab');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Home');
      await expect(page.getByRole('textbox')).toBeFocused();
      await expect(selected(page)).toHaveText('Billing');
      await page.keyboard.press(forward);
      await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
    });

    test('should go straight to the content of a panel that is not a tab stop', async ({
      mount,
      page,
      browserName,
    }) => {
      await mount(<OptOutHarness />);
      await tab(page, 'Form').focus();
      await page.keyboard.press(tabKey(browserName));
      await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
    });

    test('should go on with the arrows after a click', async ({ mount, page }) => {
      await mount(<TabsHarness />);
      // Does not focus the button by itself in any browser, as a real click in Safari 16.
      await tab(page, 'Billing').evaluate((element: HTMLElement) => element.click());
      await expect(tab(page, 'Billing')).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(selected(page)).toHaveText('Profile');
    });
  });

  test.describe('tab stop', () => {
    for (const strict of [false, true]) {
      const suffix = strict ? ' in StrictMode' : '';

      /** Selected value, disabled tabs, and the only tab stop. */
      for (const [name, initial, disabled, expected] of [
        ['the selected tab', 'Security', [], 'Security'],
        ['the selected tab, also disabled', 'Team', ['Team'], 'Team'],
        ['the first tab without a matching value', 'Unknown', [], 'Profile'],
        ['the first tab when all are disabled', 'Unknown', ['Profile', 'Billing', 'Team', 'Security'], 'Profile'],
      ] as const) {
        test(`should be ${name}${suffix}`, async ({ mount, page, browserName }) => {
          await mount(<TabsHarness strict={strict} initial={initial} disabled={[...disabled]} />);
          await expect.poll(() => stops(page.getByRole('tablist'))).toEqual([expected]);
          await page.getByRole('button', { name: 'Before' }).focus();
          await page.keyboard.press(tabKey(browserName));
          await expect(tab(page, expected)).toBeFocused();
        });
      }

      test(`should leave the first tab once another is selected${suffix}`, async ({ mount, page }) => {
        await mount(<TabsHarness strict={strict} initial="Unknown" />);
        await expect.poll(() => stops(page.getByRole('tablist'))).toEqual(['Profile']);
        await tab(page, 'Security').click();
        await expect.poll(() => stops(page.getByRole('tablist'))).toEqual(['Security']);
      });

      test(`should stay single when tabs come, go and hide without a render of the list${suffix}`, async ({
        mount,
        page,
      }) => {
        await mount(<DynamicHarness strict={strict} initial="Late 1" />);
        const list = page.getByRole('tablist');
        const act = (action: string) =>
          page.evaluate((detail) => window.dispatchEvent(new CustomEvent('late-tabs', { detail })), action);
        await expect.poll(() => stops(list)).toEqual(['Late 1']);
        await act('add');
        await expect(tab(page, 'Late 2')).toBeVisible();
        await expect.poll(() => stops(list)).toEqual(['Late 1']);
        await act('hide');
        await expect(tab(page, 'Late 1')).toBeHidden();
        await expect.poll(() => stops(list)).toEqual(['Fragment']);
        await act('hide');
        await expect.poll(() => stops(list)).toEqual(['Late 1']);
        await act('remove');
        await expect.poll(() => stops(list)).toEqual(['Fragment']);
        await act('add');
        await expect.poll(() => stops(list)).toEqual(['Late 1']);
      });
    }

    test('should be there when a list without a matching value is shown', async ({ mount, page }) => {
      await mount(<HiddenListHarness />);
      await tab(page, 'Two').click();
      expect(await stops(page.getByRole('tablist', { name: 'inner' }))).toEqual(['A']);
    });

    test('should follow the keys through a fragment and a wrapper component', async ({ mount, page }) => {
      await mount(<DynamicHarness initial="Late 1" />);
      await tab(page, 'Late 1').focus();
      for (const name of ['Fragment', 'Wrapped', 'Late 1']) {
        await page.keyboard.press('ArrowRight');
        await expect(tab(page, name)).toBeFocused();
        await expect(page.getByRole('tabpanel', { name })).toHaveText(`${name} content`);
      }
    });
  });

  test.describe('nesting', () => {
    for (const strict of [false, true]) {
      test(`should keep the keys of each list to itself${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
        const component = await mount(<NestedHarness strict={strict} />);
        await tab(page, 'shown one').focus();
        await page.keyboard.press('ArrowRight');
        await expect(tab(page, 'shown two')).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(tab(page, 'shown one')).toBeFocused();
        await expect(selected(page, 'outer')).toHaveText('outer one');
        await tab(page, 'outer one').focus();
        await page.keyboard.press('End');
        await expect(tab(page, 'outer two')).toBeFocused();
        await settle(page);
        await expect(component.getByTestId('log')).toHaveText('shown:two shown:one outer:two');

        // This one was in a hidden panel until now.
        await expect.poll(() => stops(page.getByRole('tablist', { name: 'late' }))).toEqual(['late one']);
        await expect(page.getByRole('tabpanel', { name: 'late one' })).toHaveText('late first');
      });
    }
  });

  test.describe('state', () => {
    test('should follow its parent, and ask it for a new value only', async ({ mount, page }) => {
      const component = await mount(<ControlledHarness />);
      await tab(page, 'A').click();
      await tab(page, 'B').click();
      await expect(page.getByRole('tabpanel')).toHaveText('Second');
      await tab(page, 'A').click();
      await page.getByRole('button', { name: 'Set B' }).click();
      await expect(selected(page)).toHaveText('B');
      await expect(component.getByTestId('log')).toHaveText('B A');
    });

    test('should keep its selection when its parent refuses', async ({ mount, page }) => {
      const component = await mount(<ControlledHarness refuses />);
      await press(page, tab(page, 'A'), 'ArrowRight');
      await expect(component.getByTestId('log')).toHaveText('B');
      await expect(tab(page, 'B')).toBeFocused();
      await expect(selected(page)).toHaveText('A');
      expect(await stops(page.getByRole('tablist'))).toEqual(['A']);
    });

    test('should keep what the user typed in a panel', async ({ mount, page }) => {
      await mount(<TabsHarness initial="Billing" />);
      await page.getByRole('textbox').fill('4242');
      await tab(page, 'Security').click();
      await expect(page.getByRole('textbox')).toHaveCount(0);
      await tab(page, 'Billing').click();
      await expect(page.getByRole('textbox')).toHaveValue('4242');
    });
  });

  test.describe('layout', () => {
    test('should hide the other panels whatever their display', async ({ mount, page, browserName }) => {
      const component = await mount(<DisplayHarness />);
      await expect(component.getByTestId('shown')).toHaveCSS('display', 'flex');
      for (const id of ['class', 'inline']) {
        await expect(component.getByTestId(id)).toHaveCSS('display', 'none');
      }
      await component.getByTestId('shown').focus();
      await page.keyboard.press(tabKey(browserName));
      await expect(component.getByRole('button', { name: 'In a class', includeHidden: true })).not.toBeFocused();
      await tab(page, 'inline').click();
      await expect(component.getByTestId('inline')).toHaveCSS('display', 'flex');
      await expect(component.getByTestId('shown')).toHaveCSS('display', 'none');
    });

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`should wrap without overflow at 320px in ${dir}`, async ({ mount, page }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await mount(<WrappingHarness dir={dir} />);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
        const rows = new Set<number>();
        for (const one of await page.getByRole('tab').all()) {
          const { x, y, width, height } = (await one.boundingBox())!;
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x + width).toBeLessThanOrEqual(320);
          expect(height).toBeGreaterThanOrEqual(24);
          rows.add(y);
        }
        expect(rows.size).toBeGreaterThan(1);
      });
    }

    test('should keep the line of the selected tab attached to it on every row at 320px', async ({ mount, page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mount(<WrappingHarness />);
      const tabs = await page.getByRole('tab').all();
      const rows = new Set<number>();
      for (const one of tabs) {
        await one.click();
        await expect(one).toHaveAttribute('aria-selected', 'true');
        rows.add((await one.boundingBox())!.y);
        const lines = await page.getByRole('tab').evaluateAll((all) =>
          all
            .filter((element) => !/, 0\)$|^transparent$/.test(getComputedStyle(element).borderBottomColor))
            .map((element) => {
              const { left, width, bottom } = element.getBoundingClientRect();
              // Nothing covers the line, in particular not the next row.
              return {
                name: element.textContent,
                isOnTop: document.elementFromPoint(left + width / 2, bottom - 1) === element,
              };
            })
        );
        expect(lines).toEqual([{ name: await one.textContent(), isOnTop: true }]);
      }
      expect(rows.size).toBeGreaterThan(1);
    });

    test('should mark the selected tab with a line, not with a color alone', async ({ mount, page }) => {
      await mount(<TabsHarness />);
      await expectStyle(tab(page, 'Profile'), {
        color: token('semantic-ui-text-primary'),
        'border-bottom': `${token('semantic-ui-border-width-medium')} solid ${token('semantic-interactive-action-primary-default')}`,
      });
      await expectStyle(tab(page, 'Security'), {
        color: token('semantic-ui-text-secondary'),
        'border-bottom-color': 'transparent',
      });
      await expectStyle(tab(page, 'Team'), {
        color: token('semantic-ui-text-tertiary'),
        cursor: token('semantic-interactive-cursor-disabled'),
      });
    });

    test('should mark the selected tab only in forced colors', async ({ mount, page, browserName }) => {
      test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
      await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
      await mount(<TabsHarness />);
      const line = (name: string) =>
        tab(page, name).evaluate((element) => {
          return getComputedStyle(element).borderBottomColor;
        });
      const [on, off, disabled] = [await line('Profile'), await line('Security'), await line('Team')];
      expect(on).not.toBe(off);
      expect(disabled).toBe(off);
    });

    test('should not animate with reduced motion', async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mount(<TabsHarness />);
      await expect(tab(page, 'Profile')).toHaveCSS('transition-duration', '0s');
    });
  });

  test.describe('contrast in the default theme', () => {
    test('should pass axe in every mode', async ({ mount, page }) => {
      await mount(<TabsHarness />);
      await expectAccessibleInEveryMode(page);
    });

    THEME_MODES.forEach((mode) => {
      test(`should show the line, the texts and the focus ring in ${mode} mode`, async ({
        mount,
        page,
        browserName,
      }) => {
        await setThemeMode(page, mode);
        await mount(<TabsHarness />);
        const line = await paintedContrast(tab(page, 'Profile'), 'border-bottom-color', 'surrounding');
        expect(line).toBeGreaterThanOrEqual(UI_CONTRAST);
        for (const name of ['Profile', 'Security', 'Team']) {
          const contrast = await paintedContrast(tab(page, name), 'color', 'surrounding');
          expect.soft(contrast, name).toBeGreaterThanOrEqual(textContrast(mode));
        }
        await page.getByRole('button', { name: 'Before' }).focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(tab(page, 'Profile')).toBeFocused();
        await expect(tab(page, 'Profile')).toHaveCSS('outline-style', 'solid');
        const ring = await paintedContrast(tab(page, 'Profile'), 'outline-color', 'surrounding');
        expect(ring).toBeGreaterThanOrEqual(UI_CONTRAST);
      });
    });
  });
});

test('A tab outside Tabs should be rejected', async ({ mount, page }) => {
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  await mount(<LoneTabHarness />);
  await expect.poll(() => errors).toEqual([expect.stringContaining('Tab must be used inside Tabs')]);
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(<TabsVariantsHarness />);
    await expect(component).toHaveScreenshot('tabs-all-variants.png');
  });
});
