import { execFileSync } from 'node:child_process';
import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

type Page = ReturnType<MountResult['page']>;
type Locator = ReturnType<MountResult['locator']>;

/** Fails a test when React reports an error: invalid nesting, unknown props, lost updates. */
export function failOnReactErrors(): void {
  const errors: string[] = [];
  test.beforeEach(({ page }) => {
    errors.length = 0;
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
  });
  test.afterEach(() => expect(errors).toEqual([]));
}

/** Renders an expression written with `h`, React and the package in a Node process, without any DOM. */
export const renderOnServer = (expression: string): string =>
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `
        import { createElement as h } from 'react';
        import { renderToString } from 'react-dom/server';
        import * as ds from '@grasdouble/lufa_design-system';
        process.stdout.write(renderToString(${expression}));
      `,
    ],
    { encoding: 'utf8' }
  );

export const isOpen = (surface: Locator): Promise<boolean> =>
  surface.evaluate((element) => element.matches(':popover-open'));

/** Safari on macOS only goes through buttons and links with Option+Tab, unless the user changed that setting. */
export const tabKey = (browserName: string): string =>
  browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

/** Safari does not focus a clicked button, so tests that check the focus open with the keyboard. */
export async function press(page: Page, button: Locator, key = 'Enter'): Promise<void> {
  await button.focus();
  await page.keyboard.press(key);
}

/**
 * The address that an action opens in a new tab, which is then closed. In Chromium it comes from the browser:
 * with several workers, Playwright sometimes never reports a tab that loads while it attaches to it.
 */
export async function openedTab(page: Page, browserName: string, action: () => Promise<void>): Promise<string> {
  if (browserName !== 'chromium') {
    const [tab] = await Promise.all([page.context().waitForEvent('page'), action()]);
    // It can still be blank when it is reported.
    await tab.waitForURL(/^http/);
    const address = tab.url();
    await tab.close();
    return address;
  }
  const session = await page.context().newCDPSession(page);
  const readTabs = async () =>
    (await session.send('Target.getTargets')).targetInfos.filter(({ type }) => type === 'page');
  const known = new Set((await readTabs()).map(({ targetId }) => targetId));
  await action();
  let opened = { targetId: '', url: '' };
  await expect
    .poll(async () => {
      opened = (await readTabs()).find(({ targetId }) => !known.has(targetId)) ?? opened;
      return opened.url;
    }, 'address of the new tab')
    .toMatch(/^http/);
  await session.send('Target.closeTarget', { targetId: opened.targetId });
  await session.detach();
  return opened.url;
}

/** The free space between a trigger and its surface, on the side where the surface is. */
export async function measure(trigger: Locator, surface: Locator) {
  const [anchor, box] = [(await trigger.boundingBox())!, (await surface.boundingBox())!];
  const above = anchor.y - (box.y + box.height);
  const below = box.y - (anchor.y + anchor.height);
  return {
    side: below >= 0 ? 'bottom' : above >= 0 ? 'top' : 'over',
    gap: Math.max(above, below),
    left: box.x - anchor.x,
    right: anchor.x + anchor.width - (box.x + box.width),
    center: box.x + box.width / 2 - (anchor.x + anchor.width / 2),
    box,
  };
}

/** Whether a box is entirely in the viewport. */
export async function isInViewport(page: Page, surface: Locator): Promise<boolean> {
  const { x, y, width, height } = (await surface.boundingBox())!;
  const viewport = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  }));
  return x >= 0 && y >= 0 && x + width <= viewport.width + 0.5 && y + height <= viewport.height + 0.5;
}

/** The two older generations of browsers that the components support, reproduced in a current one. */
export type OldBrowser = 'without anchor positioning' | 'without popover';

/** Hides the recent APIs. Call it before the first mount, because the components look for them once. */
export async function pretend(page: Page, browser: OldBrowser): Promise<void> {
  await page.evaluate((withoutPopover) => {
    CSS.supports = () => false;
    const style = document.head.appendChild(document.createElement('style'));
    // The declarations that an older browser ignores.
    style.textContent = '[data-placement] { position-area: none !important; position-try: none !important; }';
    if (!withoutPopover) {
      // It does not know this option either.
      const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover')!;
      const showPopover = descriptor.value as (this: HTMLElement) => void;
      HTMLElement.prototype.showPopover = function showWithoutSource() {
        showPopover.call(this);
      };
      return;
    }
    for (const name of ['popover', 'showPopover', 'hidePopover', 'togglePopover', 'popoverTargetElement']) {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
    }
    // Without the API, the browser does not hide the elements that have the attribute.
    style.textContent += ':where([popover]) { display: block; }';
  }, browser === 'without popover');
}

/** Counts the scroll and resize listeners on the document and the window. Call it before the first mount. */
export async function countPageListeners(page: Page): Promise<() => Promise<number>> {
  await page.evaluate(() => {
    const active = new Set<string>();
    const ids = new Map<unknown, number>();
    const key = (type: string, listener: unknown) => {
      if (!ids.has(listener)) ids.set(listener, ids.size);
      return `${type} ${ids.get(listener)}`;
    };
    for (const target of [document, window]) {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      target.addEventListener = (type: string, listener: EventListener, options?: AddEventListenerOptions) => {
        if (type === 'scroll' || type === 'resize') active.add(key(type, listener));
        add(type, listener, options);
      };
      target.removeEventListener = (type: string, listener: EventListener, options?: EventListenerOptions) => {
        active.delete(key(type, listener));
        remove(type, listener, options);
      };
    }
    Object.assign(window, { countPageListeners: () => active.size });
  });
  return () => page.evaluate(() => (window as unknown as { countPageListeners: () => number }).countPageListeners());
}
