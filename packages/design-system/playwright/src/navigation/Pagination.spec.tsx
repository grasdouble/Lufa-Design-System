import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Pagination } from '@grasdouble/lufa_design-system';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { failOnReactErrors, press, renderOnServer, tabKey } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import {
  ButtonPagesHarness,
  DirectionsHarness,
  FocusHarness,
  FormattedHarness,
  LinkPagesHarness,
  PaginationHydrationHarness,
  PaginationPropsHarness,
  PaginationVariantsHarness,
  SizedHarness,
  TranslatedHarness,
} from './Pagination.harness';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

const noop = () => undefined;
const control = (page: Page, name: string) => page.getByRole('navigation').locator(`[aria-label="${name}"]`);
const current = (page: Page) => page.getByRole('navigation').locator('[aria-current="page"]');
const hash = (page: Page) => page.evaluate(() => window.location.hash);
/** The navigation and the name of what has the focus. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return 'nothing';
    const navigation = element.closest('nav')?.getAttribute('aria-label');
    return [navigation, element.getAttribute('aria-label') ?? element.textContent].filter(Boolean).join(' ');
  });
const settle = (page: Page) => page.waitForTimeout(150);
/** The visible content of the list, without the two steps. */
const slots = async (nav: Locator) => (await nav.locator('li').allTextContents()).slice(1, -1).join(' ');

failOnReactErrors();

test.describe('Pagination semantics', () => {
  for (const strict of [false, true]) {
    test(`should expose a named list of buttons and mark the current page${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      await mount(<ButtonPagesHarness strict={strict} initialPage={5} />);
      await expect(page.getByRole('navigation')).toMatchAriaSnapshot(`
        - navigation "Pagination":
          - list:
            - listitem:
              - button "Previous page"
            - listitem:
              - button "Page 1"
            - listitem:
              - button "Page 4"
            - listitem:
              - button "Page 5"
            - listitem:
              - button "Page 6"
            - listitem:
              - button "Page 20"
            - listitem:
              - button "Next page"
      `);
      await expect(page.locator('ol')).toHaveCount(1);
      await expect(current(page)).toHaveCount(1);
      await expect(current(page)).toHaveAccessibleName('Page 5');
    });
  }

  /** Page, page count, and what the list shows. */
  const lists = [
    [1, 0, ''],
    [1, 1, '1'],
    [4, 7, '1 2 3 4 5 6 7'],
    [1, 8, '1 2 3 4 5 … 8'],
    [4, 8, '1 2 3 4 5 … 8'],
    [5, 8, '1 … 4 5 6 7 8'],
    [8, 8, '1 … 4 5 6 7 8'],
    [4, 20, '1 2 3 4 5 … 20'],
    [5, 20, '1 … 4 5 6 … 20'],
    [16, 20, '1 … 15 16 17 … 20'],
    [17, 20, '1 … 16 17 18 19 20'],
    [20, 20, '1 … 16 17 18 19 20'],
    [30, 20, '1 … 16 17 18 19 20'],
  ] as const;
  test('should show the first, the last and the surrounding pages, always in as many places', async ({ mount }) => {
    const component = await mount(
      <div>
        {lists.map(([page, pageCount]) => (
          <Pagination
            key={`${page} of ${pageCount}`}
            aria-label={`${page} of ${pageCount}`}
            page={page}
            pageCount={pageCount}
            onPageChange={noop}
          />
        ))}
      </div>
    );
    for (const [page, pageCount, expected] of lists) {
      const nav = component.getByRole('navigation', { name: `${page} of ${pageCount}`, exact: true });
      expect.soft(await slots(nav), `${page} of ${pageCount}`).toBe(expected);
    }
  });

  test('should translate every string, digits included', async ({ mount, page }) => {
    const component = await mount(<TranslatedHarness />);
    await expect(page.getByRole('navigation')).toHaveAccessibleName('ترقيم الصفحات');
    expect(await slots(component)).toBe('١ … ٤ ٥ ٦ … ٢٠');
    expect(await component.getByRole('button').evaluateAll((all) => all.map((one) => one.ariaLabel))).toEqual([
      'السابق',
      'صفحة ١',
      'صفحة ٤',
      'صفحة ٥',
      'صفحة ٦',
      'صفحة ٢٠',
      'التالي',
    ]);
  });

  test('should keep the visible text in the default label when the digits change', async ({ mount, page }) => {
    await mount(<FormattedHarness />);
    await expect(page.getByRole('button', { name: 'Page 02' })).toHaveText('02');
  });

  test('should give its ref and native props to the navigation', async ({ mount, page }) => {
    const component = await mount(<PaginationPropsHarness />);
    await component.getByRole('button', { name: 'Read ref' }).click();
    await expect(component.getByTestId('ref')).toHaveText('pages');
    await expect(page.locator('nav#pages')).toHaveClass(/consumer/);
  });

  test('should hydrate its server markup without repair, and without taking the focus', async ({ mount, page }) => {
    const serverHtml = renderOnServer(
      `h(ds.Pagination, { page: 20, pageCount: 20, getLinkProps: (page) => ({ href: '?page=' + page }) })`
    );
    expect(serverHtml).toContain('href="?page=19"');
    const component = await mount(<PaginationHydrationHarness serverHtml={serverHtml} />);
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
    expect(await focused(page)).toBe('nothing');
  });
});

test.describe('Pagination buttons', () => {
  test('should request a page, the previous and the next ones, but not the current one', async ({ mount, page }) => {
    const component = await mount(<ButtonPagesHarness initialPage={5} />);
    await control(page, 'Page 6').click();
    await expect(current(page)).toHaveText('6');
    await control(page, 'Page 6').click();
    await control(page, 'Next page').click();
    await expect(current(page)).toHaveText('7');
    await control(page, 'Previous page').click();
    await expect(current(page)).toHaveText('6');
    await expect(component.getByTestId('log')).toHaveText('6 7 6');
  });

  for (const [key, name] of [
    ['Enter', 'Page 5'],
    ['Space', 'Page 5'],
  ] as const) {
    test(`should keep the focus on the page chosen with ${key} when the list changes around it`, async ({
      mount,
      page,
    }) => {
      await mount(<ButtonPagesHarness />);
      await press(page, control(page, name), key);
      await expect(current(page)).toHaveText('5');
      expect(await slots(page.getByRole('navigation'))).toBe('1 … 4 5 6 … 20');
      await expect(control(page, name)).toBeFocused();
    });
  }

  for (const [step, initialPage, last] of [
    ['Next page', 2, '3'],
    ['Previous page', 2, '1'],
  ] as const) {
    test(`should keep the focus on "${step}" at the end, where it does nothing`, async ({ mount, page }) => {
      const component = await mount(<ButtonPagesHarness initialPage={initialPage} pageCount={3} />);
      const button = control(page, step);
      await expect(button).not.toHaveAttribute('aria-disabled');
      await press(page, button);
      await expect(current(page)).toHaveText(last);
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      await expect(button).toBeFocused();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Space');
      await button.click({ force: true });
      await settle(page);
      await expect(component.getByTestId('log')).toHaveText(last);
    });
  }

  test('should go back to the last page from a page that no longer exists', async ({ mount, page }) => {
    const component = await mount(<ButtonPagesHarness initialPage={8} pageCount={3} />);
    await expect(current(page)).toHaveCount(0);
    await expect(control(page, 'Next page')).toHaveAttribute('aria-disabled', 'true');
    await control(page, 'Previous page').click();
    await expect(component.getByTestId('log')).toHaveText('3');
  });

  test('should offer no page when there is none', async ({ mount, page }) => {
    await mount(<ButtonPagesHarness initialPage={3} pageCount={0} />);
    await expect(control(page, 'Previous page')).toHaveAttribute('aria-disabled', 'true');
    await expect(control(page, 'Next page')).toHaveAttribute('aria-disabled', 'true');
  });
});

test.describe('Pagination links', () => {
  for (const router of [false, true]) {
    const kind = router ? 'router' : 'native';
    const routed = router ? '#routed-' : '#';

    test(`should follow ${kind} links and mark the current one`, async ({ mount, page }) => {
      await mount(<LinkPagesHarness router={router} initialPage={5} />);
      await expect(page.getByRole('link', { name: 'Page 6' })).toHaveAttribute('href', '#page-6');
      await page.getByRole('link', { name: 'Page 6' }).click();
      await expect.poll(() => hash(page)).toBe(`${routed}page-6`);
      await expect(current(page)).toHaveText('6');
      await press(page, page.getByRole('link', { name: 'Next page' }));
      await expect.poll(() => hash(page)).toBe(`${routed}page-7`);
      // The address changes before the links
      await expect(current(page)).toHaveText('7');
      await press(page, page.getByRole('link', { name: 'Previous page' }));
      await expect.poll(() => hash(page)).toBe(`${routed}page-6`);
      await expect(page.getByRole('button', { name: 'page' })).toHaveCount(0);
    });

    test(`should let a modified click open a ${kind} link in a new tab`, async ({ mount, page }) => {
      await mount(<LinkPagesHarness router={router} initialPage={5} />);
      const [tab] = await Promise.all([
        page.context().waitForEvent('page'),
        page.getByRole('link', { name: 'Page 6' }).click({ modifiers: ['ControlOrMeta'] }),
      ]);
      expect(tab.url()).toContain('#page-6');
      expect(await hash(page)).toBe('');
    });

    for (const [step, initialPage] of [
      ['Previous page', 1],
      ['Next page', 3],
    ] as const) {
      test(`should not offer "${step}" as a ${kind} link at the end`, async ({ mount, page }) => {
        await mount(<LinkPagesHarness router={router} initialPage={initialPage} pageCount={3} />);
        const link = control(page, step);
        await expect(link).toHaveRole('link');
        await expect(link).toHaveAttribute('aria-disabled', 'true');
        await expect(link).not.toHaveAttribute('href');
        await expect(link).not.toHaveAttribute('disabled');
        await link.click({ force: true });
        await settle(page);
        expect(await hash(page)).toBe('');
      });
    }

    /** Page, page count, and the pages whose link was asked for. */
    for (const [initialPage, pageCount, expected] of [
      [1, 3, '1 2 3'],
      [3, 3, '1 2 3'],
      [1, 1, '1'],
      [8, 3, '1 2 3'],
      [3, 0, 'none'],
      [10, 20, '1 9 10 11 20'],
    ] as const) {
      test(`should only ask for existing ${kind} links on page ${initialPage} of ${pageCount}`, async ({ mount }) => {
        const component = await mount(
          <LinkPagesHarness router={router} initialPage={initialPage} pageCount={pageCount} />
        );
        await component.getByRole('button', { name: 'Report' }).click();
        await expect(component.getByTestId('asked')).toHaveText(expected);
      });
    }
  }
});

test.describe('Pagination focus with links', () => {
  const step = (page: Page, navigation: string, name: string) =>
    page.getByRole('navigation', { name: navigation }).locator(`[aria-label="${name}"]`);
  const goTo = (page: Page, target: number) =>
    page.evaluate((next) => {
      window.location.hash = `page-${next}`;
    }, target);
  const expectUnavailable = (page: Page, navigation: string, name: string) =>
    expect(step(page, navigation, name)).toHaveAttribute('aria-disabled', 'true');

  for (const router of [false, true]) {
    for (const strict of [false, true]) {
      test.describe(`${router ? 'router' : 'native'}${strict ? ' in StrictMode' : ''}`, () => {
        /** Followed step, and the tab stops around it once it leads nowhere. */
        for (const [navigation, name, before, after] of [
          ['Top', 'Next page', 'Top Page 3', 'Bottom Previous page'],
          ['Top', 'Previous page', 'Before', 'Top Page 1'],
          ['Bottom', 'Next page', 'Bottom Page 3', 'After'],
          ['Bottom', 'Previous page', 'Top Next page', 'Bottom Page 1'],
        ] as const) {
          test(`should keep the focus on "${navigation} ${name}", but not as a tab stop`, async ({
            mount,
            page,
            browserName,
          }) => {
            await mount(<FocusHarness router={router} strict={strict} />);
            const kept = step(page, navigation, name);
            await press(page, kept);
            await expectUnavailable(page, navigation, name);
            await settle(page);
            expect(await focused(page)).toBe(`${navigation} ${name}`);
            await expect(kept).toHaveCSS('outline-style', 'solid');

            await page.keyboard.press(tabKey(browserName));
            expect(await focused(page)).toBe(after);
            await kept.focus();
            await page.keyboard.press(`Shift+${tabKey(browserName)}`);
            expect(await focused(page)).toBe(before);
          });
        }

        test('should not take the focus on mount, nor stop Tab on a step that leads nowhere', async ({
          mount,
          page,
          browserName,
        }) => {
          await mount(<FocusHarness router={router} strict={strict} initialPage={3} />);
          await expectUnavailable(page, 'Top', 'Next page');
          await settle(page);
          expect(await focused(page)).toBe('nothing');
          const stops: string[] = [];
          for (let count = 0; count < 10; count++) {
            await page.keyboard.press(tabKey(browserName));
            stops.push(await focused(page));
          }
          const pages = ['Previous page', 'Page 1', 'Page 2', 'Page 3'];
          expect(stops).toEqual([
            'Before',
            ...pages.map((name) => `Top ${name}`),
            ...pages.map((name) => `Bottom ${name}`),
            'After',
          ]);
        });

        test('should leave the focus where the user put it before the page changed', async ({ mount, page }) => {
          await mount(<FocusHarness router={router} strict={strict} delay={600} />);
          await press(page, step(page, 'Top', 'Next page'));
          await page.getByRole('button', { name: 'Before' }).focus();
          await expectUnavailable(page, 'Top', 'Next page');
          await settle(page);
          expect(await focused(page)).toBe('Before');
        });

        test('should leave the focus nowhere when the user left the step before the page changed', async ({
          mount,
          page,
        }) => {
          await mount(<FocusHarness router={router} strict={strict} delay={600} />);
          await press(page, step(page, 'Top', 'Next page'));
          await page.evaluate(() => (document.activeElement as HTMLElement).blur());
          await expectUnavailable(page, 'Top', 'Next page');
          await settle(page);
          expect(await focused(page)).toBe('nothing');
        });

        test('should not move the focus when the page changes for another reason', async ({ mount, page }) => {
          await mount(<FocusHarness router={router} strict={strict} />);
          await expect(step(page, 'Top', 'Next page')).toBeVisible();
          await goTo(page, 3);
          await expectUnavailable(page, 'Top', 'Next page');
          await settle(page);
          expect(await focused(page)).toBe('nothing');

          // Back, then forward again, with the focus on the step. A native link stays the same element.
          await page.evaluate(() => window.history.back());
          await expect(step(page, 'Top', 'Next page')).not.toHaveAttribute('aria-disabled');
          await step(page, 'Top', 'Next page').focus();
          await page.evaluate(() => window.history.forward());
          await expectUnavailable(page, 'Top', 'Next page');
          await settle(page);
          expect(await focused(page)).toBe(router ? 'nothing' : 'Top Next page');
        });

        test('should forget an earlier press when the browser comes back to the page', async ({ mount, page }) => {
          await mount(<FocusHarness router={router} strict={strict} initialPage={1} />);
          const shown = page.locator('[aria-current]').first();
          await press(page, step(page, 'Top', 'Next page'));
          await expect(shown).toHaveText('2');
          await page.evaluate(() => window.history.back());
          await expect(shown).toHaveText('1');
          expect(await focused(page)).toBe('Top Next page');
          await goTo(page, 3);
          await expectUnavailable(page, 'Top', 'Next page');
          await settle(page);
          expect(await focused(page)).toBe(router ? 'nothing' : 'Top Next page');
        });

        for (const results of ['effect', 'layout effect'] as const) {
          for (const navigation of ['Top', 'Bottom']) {
            test(`should let the results take the focus from "${navigation}" in ${results === 'effect' ? 'an effect' : 'a layout effect'}`, async ({
              mount,
              page,
            }) => {
              await mount(<FocusHarness router={router} strict={strict} results={results} />);
              await press(page, step(page, navigation, 'Next page'));
              await expectUnavailable(page, navigation, 'Next page');
              await settle(page);
              expect(await focused(page)).toBe('Results');
            });
          }
        }
      });
    }
  }
});

test.describe('Pagination layout', () => {
  test('should point its steps in the reading direction', async ({ mount, page }) => {
    await mount(<DirectionsHarness />);
    for (const [name, flip] of [
      ['ltr', 1],
      ['rtl', -1],
    ] as const) {
      const nav = page.getByRole('navigation', { name });
      const icons = await nav
        .locator('[aria-label$=" page"] > span')
        .evaluateAll((all) => all.map((icon) => new DOMMatrix(getComputedStyle(icon).transform).a));
      expect(icons, name).toEqual([flip, flip]);
      const [previous, next] = [
        (await nav.getByRole('button', { name: 'Previous page' }).boundingBox())!,
        (await nav.getByRole('button', { name: 'Next page' }).boundingBox())!,
      ];
      expect(Math.sign(next.x - previous.x), name).toBe(flip);
    }
  });

  for (const size of ['sm', 'md', 'lg'] as const) {
    for (const links of [false, true]) {
      test(`should make short ${links ? 'links' : 'buttons'} square in size ${size}, and not cut a long number`, async ({
        mount,
        page,
      }) => {
        await mount(<SizedHarness size={size} links={links} />);
        const height = token(`semantic-ui-height-${size}`);
        const [short, long] = [control(page, 'Page 1'), control(page, 'Page 1200')];
        await expectStyle(control(page, 'Next page'), { height });
        const [step, square, wide] = await Promise.all(
          [control(page, 'Next page'), short, long].map(async (target) => (await target.boundingBox())!)
        );
        expect([square.width, square.height]).toEqual([step.width, step.height]);
        expect(wide.width).toBeGreaterThanOrEqual(square.width);
        expect(await long.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      });
    }
  }

  test('should wrap without overflow at 320px', async ({ mount, page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await mount(<Pagination size="lg" page={500} pageCount={1000} onPageChange={noop} />);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    for (const button of await page.getByRole('button').all()) {
      const { x, width } = (await button.boundingBox())!;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(320);
    }
  });

  test('should set the current page apart in forced colors', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active' });
    await mount(<Pagination page={2} pageCount={3} onPageChange={noop} />);
    await expect(control(page, 'Page 2')).toHaveCSS('outline-style', 'solid');
    await expect(control(page, 'Page 1')).toHaveCSS('outline-style', 'none');
  });
});

test.describe('Pagination contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
        <Pagination page={5} pageCount={20} onPageChange={noop} />
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  test('should pass axe with links in every mode', async ({ mount, page }) => {
    await mount(<LinkPagesHarness pageCount={3} />);
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show the focus ring in ${mode} mode, also on a step that does nothing`, async ({
      mount,
      page,
      browserName,
    }) => {
      await setThemeMode(page, mode);
      await mount(
        <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
          <Pagination page={1} pageCount={3} onPageChange={noop} />
        </div>
      );
      for (const name of ['Previous page', 'Page 1', 'Page 2']) {
        await page.keyboard.press(tabKey(browserName));
        const button = control(page, name);
        await expect(button).toBeFocused();
        await expect(button).toHaveCSS('outline-style', 'solid');
        // The opacity of the button would also fade its ring.
        await expect(button).toHaveCSS('opacity', '1');
        expect
          .soft(await paintedContrast(button, 'outline-color', 'surrounding'), name)
          .toBeGreaterThanOrEqual(UI_CONTRAST);
      }
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(<PaginationVariantsHarness />);
    await expect(component).toHaveScreenshot('pagination-all-variants.png');
  });
});
