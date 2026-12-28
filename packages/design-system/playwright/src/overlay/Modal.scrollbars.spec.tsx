/**
 * Modal with scrollbars that take space. Headless Chromium hides them, and a launch option applies
 * to a whole file. Firefox and WebKit draw them over the page on macOS, so only Chromium can tell.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import { LongModalHarness, UncontrolledModalHarness } from './Modal.harness';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });
test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium can show its scrollbars here.');

for (const gutter of ['auto', 'stable']) {
  test(`should not move the page when its scrollbar goes away, with scrollbar-gutter: ${gutter}`, async ({
    mount,
    page,
  }) => {
    await page.addStyleTag({ content: `html { scrollbar-gutter: ${gutter}; }` });
    const component = await mount(<UncontrolledModalHarness />);
    const measure = () =>
      page.evaluate(() => ({
        page: document.body.getBoundingClientRect().width,
        scrollbar: window.innerWidth - document.body.getBoundingClientRect().right,
      }));
    const before = await measure();
    expect(before.scrollbar).toBeGreaterThan(10);
    await component.getByRole('button', { name: 'Terms' }).click();
    await expect(component.getByRole('dialog')).toBeVisible();
    expect((await measure()).page).toBe(before.page);
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    expect(await measure()).toEqual(before);
  });
}

for (const direction of ['ltr', 'rtl'] as const) {
  test(`should not close on a press of its own scrollbar in ${direction}`, async ({ mount, page }) => {
    await page.setViewportSize({ width: 600, height: 300 });
    const component = await mount(<LongModalHarness dir={direction} />);
    const dialog = component.getByRole('dialog');
    const { left, width } = await dialog.evaluate((element) => ({
      left: element.clientLeft,
      width: element.clientWidth,
    }));
    expect(width).toBeLessThan(600);
    await page.mouse.click(direction === 'ltr' ? 595 : 5, 250);
    // The press reached the scrollbar.
    await expect.poll(() => dialog.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(dialog).toHaveAttribute('data-state', 'open');
    await expect(component.getByTestId('log')).toBeEmpty();
    // Next to the scrollbar, the same press closes.
    await page.mouse.click(direction === 'ltr' ? width - 5 : left + 5, 250);
    await expect(component.getByTestId('log')).toHaveText('close:backdrop');
  });
}
