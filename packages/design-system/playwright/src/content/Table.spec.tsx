import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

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
  FieldHarness,
  FractionalHarness,
  HiddenTextHarness,
  LongCaptionHarness,
  NestedTableHarness,
  OverflowHarness,
  RingHarness,
  SortHarness,
  SortStatesHarness,
  SpillHarness,
  TableHarness,
  TableHydrationHarness,
  TablePropsHarness,
  TableVariantsHarness,
} from './Table.harness';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const settle = (page: Page) => page.waitForTimeout(150);
/** The element that scrolls: the parent of the table. */
const scroller = (page: Page) => page.locator('div:has(> table)').first();
const overflows = (element: Locator) => element.evaluate((node) => node.scrollWidth > node.clientWidth);

/** Neither a tab stop nor a region. */
async function expectPlain(page: Page): Promise<void> {
  await expect(scroller(page)).not.toHaveAttribute('tabindex');
  await expect(scroller(page)).not.toHaveAttribute('role');
  await expect(scroller(page)).not.toHaveAttribute('aria-labelledby');
  await expect(page.getByRole('region')).toHaveCount(0);
}
async function expectRegion(page: Page): Promise<void> {
  await expect(page.getByRole('region', { name: 'Invoices', exact: true })).toHaveAttribute('tabindex', '0');
  await expect(page.getByRole('region')).toHaveCount(1);
}

failOnReactErrors();

test.describe('Table semantics', () => {
  for (const hideCaption of [false, true]) {
    for (const strict of [false, true]) {
      test(`should keep the native roles with a ${hideCaption ? 'hidden' : 'visible'} caption${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        await mount(<TableHarness hideCaption={hideCaption} strict={strict} />);
        const table = page.getByRole('table', { name: 'Invoices', exact: true });
        await expect(table.getByRole('rowgroup')).toHaveCount(3);
        await expect(table.getByRole('row')).toHaveCount(4);
        await expect(table.getByRole('columnheader')).toHaveText(['Invoice', 'Client', 'Amount']);
        await expect(table.getByRole('rowheader')).toHaveText(['42', '43', 'Total']);
        await expect(table.getByRole('cell')).toHaveCount(6);
      });
    }
  }

  test('should leave the native display of every table element', async ({ mount, page }) => {
    await mount(<TableHarness hideCaption />);
    const displays = await page
      .locator('table, table :not(caption *)')
      .evaluateAll((elements) =>
        Object.fromEntries(elements.map((element) => [element.localName, getComputedStyle(element).display]))
      );
    expect(displays).toEqual({
      table: 'table',
      caption: 'table-caption',
      thead: 'table-header-group',
      tbody: 'table-row-group',
      tfoot: 'table-footer-group',
      tr: 'table-row',
      th: 'table-cell',
      td: 'table-cell',
    });
  });

  test('should show or hide its caption on the screen only', async ({ mount, page }) => {
    const component = await mount(<TableHarness />);
    const height = async () => (await page.locator('caption').boundingBox())!.height;
    expect(await height()).toBeGreaterThan(20);
    await component.unmount();
    await mount(<TableHarness hideCaption />);
    expect(await height()).toBeLessThanOrEqual(1);
  });

  test('should give its ref and native props to the table, and its box props to the wrapper', async ({
    mount,
    page,
  }) => {
    const component = await mount(<TablePropsHarness />);
    await button(page, 'Read ref').click();
    await expect(component.getByTestId('ref')).toHaveText('TABLE');
    await expect(page.locator('table#invoices')).toHaveAccessibleDescription('Without taxes.');
    await expect(page.locator('table')).not.toHaveClass(/consumer/);
    await expect(scroller(page)).toHaveClass(/consumer/);
    await expect(scroller(page)).toHaveCSS('margin-top', '7px');
    await expect(scroller(page)).toHaveAttribute('dir', 'rtl');
  });
});

test.describe('Table overflow', () => {
  for (const strict of [false, true]) {
    test(`should be a region and a tab stop only while it overflows, after a resize or a new content${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      await mount(<OverflowHarness strict={strict} />);
      await expect(page.getByRole('table')).toBeVisible();
      await settle(page);
      await expectPlain(page);

      await button(page, 'Narrow').click();
      await expectRegion(page);
      await button(page, 'Wide').click();
      await expectPlain(page);

      await button(page, 'Long').click();
      await expectRegion(page);
      await button(page, 'Short').click();
      await expectPlain(page);
    });
  }

  for (const hideCaption of [false, true]) {
    test(`should name the region with a ${hideCaption ? 'hidden' : 'visible'} caption`, async ({ mount, page }) => {
      await mount(<OverflowHarness initialWidth={160} hideCaption={hideCaption} />);
      await expectRegion(page);
      await expect(page.getByRole('table')).toHaveAccessibleName('Invoices');
    });

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`should not overflow because of a long ${hideCaption ? 'hidden' : 'visible'} caption in ${dir}`, async ({
        mount,
        page,
      }) => {
        await mount(<LongCaptionHarness hideCaption={hideCaption} dir={dir} />);
        await settle(page);
        expect(await overflows(scroller(page))).toBe(false);
        // A hidden caption must not add a vertical scroll either.
        expect(await scroller(page).evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
        await expectPlain(page);
      });
    }
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`should scroll with the keyboard in ${dir}, without moving the page sideways`, async ({
      mount,
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await mount(<OverflowHarness initialWidth={160} dir={dir} />);
      await expectRegion(page);
      await button(page, 'Short').focus();
      await page.keyboard.press(tabKey(browserName));
      const region = page.getByRole('region');
      await expect(region).toBeFocused();
      await expect(region).toHaveCSS('outline-style', 'solid');
      // WebKit can ignore a key pressed as soon as the region appears.
      await expect(async () => {
        await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
        await settle(page);
        expect(await region.evaluate((element) => Math.abs(element.scrollLeft))).toBeGreaterThan(0);
      }).toPass({ timeout: 5000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

      await page.keyboard.press(tabKey(browserName));
      await expect(button(page, 'After')).toBeFocused();
    });
  }

  for (const deviceScaleFactor of [1, 1.25, 1.5]) {
    test.describe(`at a scale of ${deviceScaleFactor}`, () => {
      test.use({ deviceScaleFactor });
      for (const zoom of [1, 1.25, 1.5]) {
        for (const dir of ['ltr', 'rtl'] as const) {
          test(`should tell a table that fits from one that does not, whatever the rounding, with a zoom of ${zoom} in ${dir}`, async ({
            mount,
            page,
          }) => {
            await page.evaluate((value) => document.body.style.setProperty('zoom', String(value)), zoom);
            const component = await mount(<FractionalHarness dir={dir} />);
            const read = () =>
              component.locator('[data-case]').evaluateAll((places) =>
                places.map((place) => {
                  const box = place.firstElementChild!;
                  const table = box.firstElementChild!;
                  const scale = Number(getComputedStyle(document.body).zoom);
                  return {
                    name: (place as HTMLElement).dataset.case,
                    // Before any rounding, in the pixels of the page.
                    overflow: (table.getBoundingClientRect().width - box.getBoundingClientRect().width) / scale,
                    widths: `${box.scrollWidth} in ${box.clientWidth}`,
                    isRegion: box.getAttribute('tabindex') === '0' && box.getAttribute('role') === 'region',
                  };
                })
              );
            const cases = await read();
            expect(cases.filter(({ overflow }) => overflow < 0.01).length).toBeGreaterThan(20);
            expect(cases.filter(({ overflow }) => overflow >= 0.99).length).toBeGreaterThan(20);
            // The tables measure themselves with the first frame, all at once.
            await expect
              .poll(async () =>
                (await read()).filter(
                  ({ overflow, isRegion }) => (overflow < 0.01 && isRegion) || (overflow >= 0.99 && !isRegion)
                )
              )
              .toEqual([]);
          });
        }
      }
    });
  }

  test('should keep the hidden texts of its cells out of the scroll of the page', async ({ mount, page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await mount(<HiddenTextHarness />);
    await expectRegion(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('should be a region when a cell does not hold its content', async ({ mount, page }) => {
    await mount(<SpillHarness />);
    expect(await overflows(scroller(page))).toBe(true);
    await expectRegion(page);
  });

  test('should not start a loop of resize notifications when the region comes and goes', async ({ mount, page }) => {
    await page.evaluate(() => {
      const errors: string[] = [];
      window.addEventListener('error', ({ message }) => errors.push(message));
      Object.assign(window, { readErrors: () => errors });
    });
    await mount(<OverflowHarness strict />);
    for (const [name, expectState] of [
      ['Narrow', expectRegion],
      ['Wide', expectPlain],
      ['Long', expectRegion],
      ['Short', expectPlain],
    ] as const) {
      await button(page, name).click();
      await expectState(page);
      await settle(page);
    }
    expect(await page.evaluate(() => (window as unknown as { readErrors: () => string[] }).readErrors())).toEqual([]);
  });

  test('should skip a table that does not overflow with Tab', async ({ mount, page, browserName }) => {
    await mount(<OverflowHarness />);
    await expect(page.getByRole('table')).toBeVisible();
    await button(page, 'Short').focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(button(page, 'After')).toBeFocused();
  });

  test('should render no region on the server, then hydrate without repair and find the overflow', async ({
    mount,
    page,
  }) => {
    const serverHtml = renderOnServer(
      `h(ds.Table, { caption: 'Invoices', hideCaption: true }, h('tbody', null, h('tr', null, h('td', null, 'Unbreakable'.repeat(6)))))`
    );
    expect(serverHtml).toContain('<caption');
    expect(serverHtml).not.toMatch(/tabindex|role=|aria-labelledby/i);
    const component = await mount(<TableHydrationHarness serverHtml={serverHtml} />);
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
    await expectRegion(page);
  });
});

test.describe('Table appearance', () => {
  /** Block and inline padding, and font size, of each size. */
  for (const [size, block, inline, font] of [
    ['sm', 'spacing-tight', 'spacing-compact', 'body-small'],
    ['md', 'spacing-snug', 'spacing-default', 'body-default'],
    ['lg', 'spacing-default', 'spacing-comfortable', 'body-large'],
  ] as const) {
    test(`should space its cells in size ${size}`, async ({ mount, page }) => {
      await mount(<TableHarness size={size} />);
      const styles = {
        'padding-top': token(`semantic-ui-${block}`),
        'padding-left': token(`semantic-ui-${inline}`),
        'font-size': token(`semantic-typography-${font}`),
      };
      for (const cell of [page.getByRole('columnheader').first(), page.getByRole('rowheader').first()]) {
        await expectStyle(cell, styles);
      }
      await expectStyle(page.getByRole('cell').first(), styles);
    });
  }

  test('should align headers with their cells, and let the consumer align a column', async ({ mount, page }) => {
    await mount(<TableHarness />);
    await expect(page.getByRole('columnheader', { name: 'Invoice' })).toHaveCSS('text-align', 'start');
    await expect(page.getByRole('rowheader', { name: '42' })).toHaveCSS('text-align', 'start');
    await expect(page.getByRole('columnheader', { name: 'Amount' })).toHaveCSS('text-align', 'end');
  });

  test('should set both kinds of headers apart from cells, and the head from the rows', async ({ mount, page }) => {
    await mount(<TableHarness />);
    await expectStyle(page.getByRole('columnheader').first(), {
      'font-weight': token('semantic-typography-font-weight-semibold'),
      'border-bottom': `${token('semantic-ui-border-width-medium')} solid ${token('semantic-ui-border-strong')}`,
    });
    await expectStyle(page.getByRole('rowheader').first(), {
      // A medium weight looks like the normal one in the many fonts that do not have it.
      'font-weight': token('semantic-typography-font-weight-semibold'),
      'border-bottom': `${token('semantic-ui-border-width-thin')} solid ${token('semantic-ui-border-default')}`,
    });
    const weights = await page
      .locator('tbody tr')
      .first()
      .evaluate((row) => [...row.children].map((cell) => Number(getComputedStyle(cell).fontWeight)));
    expect(weights[0]).toBeGreaterThan(weights[1]);
  });

  for (const size of ['sm', 'md', 'lg'] as const) {
    for (const [width, dir] of [
      [900, 'ltr'],
      [200, 'ltr'],
      [200, 'rtl'],
    ] as const) {
      test(`should show the whole ring of every sort button in size ${size}, in ${width}px and ${dir}`, async ({
        mount,
        page,
        browserName,
      }) => {
        await mount(<RingHarness size={size} width={width} dir={dir} />);
        const isRegion = width === 200;
        if (isRegion) await expectRegion(page);
        const names = ['Client', 'Country', 'Reference', 'Amount', 'Date'];
        const cuts: string[] = [];
        const read = async (name: string) => {
          await expect(button(page, name)).toBeFocused();
          await expect(button(page, name)).toHaveCSS('outline-style', 'solid');
          // The browser scrolls after it moves the focus.
          await settle(page);
          const cut = await button(page, name).evaluate((element) => {
            const { outlineWidth, outlineOffset } = getComputedStyle(element);
            const ring = parseFloat(outlineWidth) + parseFloat(outlineOffset);
            const inner = element.getBoundingClientRect();
            const box = element.closest('table')!.parentElement!;
            const outer = box.getBoundingClientRect();
            return Math.max(
              outer.left - (inner.left - ring),
              inner.right + ring - (outer.left + box.clientWidth),
              outer.top - (inner.top - ring),
              inner.bottom + ring - (outer.top + box.clientHeight)
            );
          });
          if (cut > 0.5) cuts.push(`${name}: ${cut}px`);
        };
        // The browser scrolls each button into view, from both sides.
        if (isRegion) await page.keyboard.press(tabKey(browserName));
        for (const name of names) {
          await page.keyboard.press(tabKey(browserName));
          await read(name);
        }
        for (const name of names.slice(0, -1).reverse()) {
          await page.keyboard.press(`Shift+${tabKey(browserName)}`);
          await read(name);
        }
        expect(cuts).toEqual([]);
      });
    }
  }

  test('should not move under the pointer that presses a control at the edge', async ({ mount, page }) => {
    await mount(<RingHarness size="sm" width={200} />);
    await expectRegion(page);
    await button(page, 'Reference').evaluate((element) =>
      element.addEventListener('click', () => element.setAttribute('data-clicked', 'true'))
    );
    const box = (await button(page, 'Reference').boundingBox())!;
    const place = (await scroller(page).boundingBox())!;
    // Only its first pixels are visible.
    expect(box.x + box.width).toBeGreaterThan(place.x + place.width + 10);
    await page.mouse.move(box.x + 8, box.y + box.height / 2);
    await page.mouse.down();
    await settle(page);
    await page.mouse.up();
    await expect(button(page, 'Reference')).toHaveAttribute('data-clicked', 'true');
    expect(await scroller(page).evaluate((element) => element.scrollLeft)).toBe(0);
  });

  test('should not move a text field under the pointer, but show it to the keyboard', async ({
    mount,
    page,
    browserName,
  }) => {
    await mount(<FieldHarness />);
    await expectRegion(page);
    const field = page.getByRole('textbox');
    const scrolled = () => scroller(page).evaluate((element) => element.scrollLeft);
    const box = (await field.boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    await page.mouse.down();
    await expect(field).toBeFocused();
    await settle(page);
    // A press on a text field also shows its focus.
    expect(await field.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
    expect(await scrolled()).toBe(0);
    await page.mouse.up();

    await scroller(page).focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(field).toBeFocused();
    await expect.poll(scrolled).toBeGreaterThan(0);
  });

  test('should not move a text field that stops the propagation of its press', async ({ mount, page }) => {
    await mount(<FieldHarness stopsMouseDown />);
    await expectRegion(page);
    const field = page.getByRole('textbox');
    const box = (await field.boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    await page.mouse.down();
    await expect(field).toBeFocused();
    await settle(page);
    expect(await scroller(page).evaluate((element) => element.scrollLeft)).toBe(0);
    await page.mouse.up();
  });

  test('should leave a table inside a cell as it is', async ({ mount, page }) => {
    await mount(<NestedTableHarness />);
    await expectStyle(page.getByTestId('outer'), { 'padding-top': token('semantic-ui-spacing-default') });
    await expect(page.getByTestId('inner')).toHaveCSS('padding-top', '1px');
    await expect(page.getByTestId('inner')).toHaveCSS('border-bottom-width', '0px');
  });
});

test.describe('TableSortHeader', () => {
  test('should expose the order on the sorted column only, and keep the label as the name', async ({ mount, page }) => {
    await mount(<SortStatesHarness />);
    /** Column, and the order exposed to assistive technology. */
    for (const [name, sort] of [
      ['Unsorted', null],
      ['Up', 'ascending'],
      ['Down', 'descending'],
    ] as const) {
      const header = page.getByRole('columnheader', { name, exact: true });
      expect(await header.getAttribute('aria-sort'), name).toBe(sort);
      await expect(header).toHaveAttribute('scope', 'col');
      await expect(header.getByRole('button')).toHaveAccessibleName(name);
      await expect(header.getByRole('button')).toHaveText(name);
      await expect(header.locator('[aria-hidden="true"] > svg')).toHaveCount(1);
    }
    const glyphs = await page.locator('th svg').evaluateAll((all) => all.map((svg) => svg.innerHTML));
    expect(new Set(glyphs).size).toBe(3);
  });

  test('should give its ref and native props to the header cell', async ({ mount, page }) => {
    const component = await mount(<SortStatesHarness />);
    await button(page, 'Read ref').click();
    await expect(component.getByTestId('ref')).toHaveText('down');
    await expect(page.locator('th#down')).toHaveClass(/consumer/);
    await expect(page.locator('th#down')).toHaveAttribute('colspan', '2');
  });

  for (const strict of [false, true]) {
    test(`should ask for the ascending order, then the other one, from the keyboard${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      const component = await mount(<SortHarness strict={strict} />);
      const rows = page.getByRole('rowheader');
      const sorted = page.locator('[aria-sort]');
      await expect(rows).toHaveText(['Grace', 'Ada', 'Linus']);
      await expect(sorted).toHaveCount(0);

      await press(page, button(page, 'Client'), 'Enter');
      await expect(rows).toHaveText(['Ada', 'Grace', 'Linus']);
      await expect(sorted).toHaveAttribute('aria-sort', 'ascending');
      await expect(button(page, 'Client')).toBeFocused();
      await page.keyboard.press('Space');
      await expect(rows).toHaveText(['Linus', 'Grace', 'Ada']);
      await expect(sorted).toHaveAttribute('aria-sort', 'descending');
      await page.keyboard.press('Enter');
      await expect(sorted).toHaveAttribute('aria-sort', 'ascending');

      await button(page, 'Amount').click();
      await expect(rows).toHaveText(['Linus', 'Grace', 'Ada']);
      await expect(sorted).toHaveCount(1);
      await expect(page.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute('aria-sort', 'ascending');
      await expect(component.getByTestId('log')).toHaveText(
        'client:ascending client:descending client:ascending amount:ascending'
      );
    });
  }

  test('should have a target of at least 24px that follows the alignment of its column', async ({ mount, page }) => {
    await mount(<SortHarness />);
    for (const name of ['Client', 'Amount']) {
      const { width, height } = (await button(page, name).boundingBox())!;
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
    const inset = async (name: string) => {
      const [cell, target] = [
        (await page.getByRole('columnheader', { name }).boundingBox())!,
        (await button(page, name).boundingBox())!,
      ];
      return { start: target.x - cell.x, end: cell.x + cell.width - target.x - target.width };
    };
    const [client, amount] = [await inset('Client'), await inset('Amount')];
    expect(client.start).toBeLessThan(client.end);
    expect(amount.end).toBeLessThan(amount.start);
  });
});

test.describe('Table contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(<SortHarness />);
    await expectAccessibleInEveryMode(page);
  });

  test('should pass axe in every mode while it overflows', async ({ mount, page }) => {
    await mount(<OverflowHarness initialWidth={160} hideCaption />);
    await expectRegion(page);
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show the focus rings and the sort glyphs in ${mode} mode`, async ({ mount, page, browserName }) => {
      await setThemeMode(page, mode);
      await mount(<SortHarness />);
      await page.keyboard.press(tabKey(browserName));
      const sort = button(page, 'Client');
      await expect(sort).toBeFocused();
      await expect(sort).toHaveCSS('outline-style', 'solid');
      expect(await paintedContrast(sort, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
      const glyph = button(page, 'Amount').locator('[aria-hidden="true"]').first();
      expect(await paintedContrast(glyph, 'color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const component = await mount(<TableVariantsHarness />);
    await expect(component).toHaveScreenshot('table-all-variants.png');
  });
});
