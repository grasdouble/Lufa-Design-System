import { execFileSync } from 'node:child_process';
import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import type { SerializableToast } from './Toast.harness';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyle, token } from '../support/styles';
import {
  CoveredPageHarness,
  LateToasterHarness,
  RenderingToasterHarness,
  StyledPlaceHarness,
  ToasterHarness,
  ToasterHydrationHarness,
  ToastVariantsHarness,
  TwoRootsHarness,
  TwoStoresHarness,
} from './Toast.harness';

type Page = ReturnType<MountResult['page']>;
type Locator = ReturnType<MountResult['locator']>;
type StoreName = 'first' | 'second';

/** Default life of a toast, in milliseconds. */
const LIFE = 6000;

/** More than the time a message waits before it is added to its live region. */
const ANNOUNCED = 200;

const show = (page: Page, toast: SerializableToast, store?: StoreName) =>
  page.evaluate(([options, name]) => window.toastHarness.show(options, name), [toast, store] as const);
const dismiss = (page: Page, id?: string) => page.evaluate((value) => window.toastHarness.dismiss(value), id);
const count = (page: Page, store?: StoreName) => page.evaluate((name) => window.toastHarness.count(name), store);

const region = (page: Page, name = 'Notifications') => page.getByRole('region', { name });
const toast = (page: Page, title: string) => page.getByRole('group', { name: title, exact: true });
const titles = (page: Page) =>
  page
    .getByRole('region')
    .getByRole('group')
    .evaluateAll((groups) => groups.map((group) => group.querySelector('p')!.textContent));
const button = (scope: Page | Locator, name: string) => scope.getByRole('button', { name, exact: true });

/** The live regions, which are not the visible toasts. */
const live = (scope: Page | Locator, role: 'status' | 'alert') => scope.locator(`div[role="${role}"]`);

/** Stops the time of the page, which then only moves with `page.clock.runFor`. */
async function freezeTime(page: Page) {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
}

/** Activates a button with the keyboard, which also focuses it in Safari. */
async function press(page: Page, target: Locator) {
  await target.focus();
  await page.keyboard.press('Enter');
}

/** Moves the pointer, then waits: React handles a pointer that enters or leaves in a later task, the frozen time does not. */
async function point(page: Page, target?: Locator) {
  await (target ? target.hover() : page.mouse.move(0, 0));
  await page.waitForTimeout(100);
}

/** Moves the focus with the keyboard. On macOS, Safari only stops at buttons with the Option key. */
async function pressTab(page: Page) {
  const isSafari = process.platform === 'darwin' && page.context().browser()?.browserType().name() === 'webkit';
  await page.keyboard.press(isSafari ? 'Alt+Tab' : 'Tab');
}

/** Goes from the page to the first button of the toasts, as a keyboard user does. */
async function tabIntoToasts(page: Page, from = 'Open') {
  await button(page, from).focus();
  await pressTab(page);
  await expect(region(page).getByRole('button').first()).toBeFocused();
}

async function setPageHidden(page: Page, hidden: boolean) {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: value ? 'hidden' : 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

/**
 * Records each text added to a live region that was already in the page, and each region that enters
 * the page with a text in it, which some screen readers would read again.
 */
async function recordMessages(page: Page) {
  await page.evaluate(() => {
    const { messages } = window.toastHarness;
    const selector = 'div[role="status"], div[role="alert"]';
    new MutationObserver((mutations) => {
      const entered = new Set(mutations.flatMap(({ addedNodes }) => [...addedNodes]));
      for (const node of entered) {
        if (!(node instanceof Element)) continue;
        const parent = node.parentElement?.closest(selector);
        if (parent) messages.push(`${parent.role}: ${node.textContent}`);
        for (const inner of [node, ...node.querySelectorAll('*')]) {
          if (inner.matches(selector) && inner.textContent) messages.push(`with its region: ${inner.textContent}`);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  return () => page.evaluate(() => window.toastHarness.messages);
}

test.describe('Toast structure', () => {
  test('should render two empty live regions and nothing visible without a toast', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await expect(live(page, 'status')).toHaveCount(1);
    await expect(live(page, 'alert')).toHaveCount(1);
    await expect(live(page, 'status')).toBeEmpty();
    await expect(live(page, 'alert')).toBeEmpty();
    await expect(region(page)).toHaveCount(0);
  });

  test('should show a named toast, with its text and buttons, in a named region', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Invoice deleted', description: 'It was a draft.', action: 'Undo' });
    const item = region(page).getByRole('listitem').getByRole('group', { name: 'Invoice deleted' });
    await expect(item).toBeVisible();
    await expect(item.getByText('It was a draft.')).toBeVisible();
    await expect(item.getByRole('button')).toHaveCount(2);
    await expect(button(item, 'Undo')).toBeVisible();
    await expect(button(item, 'Dismiss')).toBeVisible();
    // The live regions carry the messages, so the visible toast must not be a third one.
    await expect(item).toHaveAttribute('aria-live', 'off');
  });

  test('should translate the name of the region and of the dismiss button', async ({ mount, page }) => {
    await mount(<ToasterHarness label="Messages" dismissLabel="Fermer" />);
    await show(page, { title: 'Enregistré' });
    await expect(button(region(page, 'Messages'), 'Fermer')).toBeVisible();
  });

  for (const strict of [false, true]) {
    test(`should show its toasts in the top layer${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
      await mount(<ToasterHarness strict={strict} />);
      await expect(button(page, 'Before')).toBeVisible();
      await show(page, { title: 'Saved' });
      expect(await region(page).evaluate((element) => element.matches(':popover-open'))).toBe(true);
    });
  }
});

test.describe('Toast live regions', () => {
  test('should use the alert region for errors and the status region for the others', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    const messages = await recordMessages(page);
    await show(page, { title: 'Saved', description: 'In your drafts.', variant: 'success' });
    await show(page, { title: 'Not sent', variant: 'error' });
    await expect(live(page, 'status').locator('p')).toHaveText(['Saved', 'In your drafts.']);
    await expect(live(page, 'alert').locator('p')).toHaveText(['Not sent']);
    expect((await messages()).sort()).toEqual(['alert: Not sent', 'status: In your drafts.', 'status: Saved']);
  });

  for (const strict of [false, true]) {
    test(`should add a second node for the same message, and leave the first one alone${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      await mount(<ToasterHarness strict={strict} />);
      await expect(button(page, 'Before')).toBeVisible();
      const messages = await recordMessages(page);
      await show(page, { title: 'Copied' });
      const first = await live(page, 'status').locator('p').elementHandle();
      await show(page, { title: 'Copied' });
      await expect(live(page, 'status').locator('p')).toHaveText(['Copied', 'Copied']);
      expect(await first.evaluate((element) => element.isConnected)).toBe(true);
      expect(await messages()).toEqual(['status: Copied', 'status: Copied']);
      // Both roles are atomic by default: a new message would come with all the others.
      await expect(live(page, 'status')).toHaveAttribute('aria-atomic', 'false');
      await expect(live(page, 'alert')).toHaveAttribute('aria-atomic', 'false');
    });
  }

  test('should keep the same regions while messages come and go', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    const handles = [await live(page, 'status').elementHandle(), await live(page, 'alert').elementHandle()];
    await show(page, { title: 'Saved' });
    await show(page, { title: 'Not sent', variant: 'error' });
    await expect(live(page, 'alert')).toHaveText('Not sent');
    await dismiss(page);
    await expect(live(page, 'alert')).toBeEmpty();
    await expect(live(page, 'status')).toBeEmpty();
    for (const handle of handles) expect(await handle.evaluate((element) => element.isConnected)).toBe(true);
  });

  test('should add the messages after the regions when toasts were waiting for the toaster', async ({
    mount,
    page,
  }) => {
    const component = await mount(<LateToasterHarness />);
    const messages = await recordMessages(page);
    await show(page, { title: 'Early', variant: 'error' });
    await button(component, 'Toggle').click();
    await expect(toast(page, 'Early')).toBeVisible();
    await expect(live(page, 'alert')).toHaveText('Early');
    expect(await messages()).toEqual(['alert: Early']);
    // The same toast on a new mount is an old message.
    await button(component, 'Toggle').click();
    await button(component, 'Toggle').click();
    await expect(toast(page, 'Early')).toBeVisible();
    await page.waitForTimeout(ANNOUNCED);
    expect(await messages()).toEqual(['alert: Early']);
  });

  test('should add an error in time while another toast is replaced without end', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await show(page, { title: 'Not sent', variant: 'error' });
    for (let percent = 0; percent < 20; percent++) {
      await show(page, { id: 'upload', title: `${percent}%` });
      await page.clock.runFor(20);
    }
    await expect(live(page, 'alert')).toHaveText('Not sent');
  });
});

test.describe('Toast timing', () => {
  for (const strict of [false, true]) {
    test(`should expire after six seconds${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
      await mount(<ToasterHarness strict={strict} />);
      await expect(button(page, 'Before')).toBeVisible();
      await freezeTime(page);
      await show(page, { title: 'Saved' });
      await page.clock.runFor(LIFE - 1);
      await expect(toast(page, 'Saved')).toBeVisible();
      await page.clock.runFor(1);
      await expect(toast(page, 'Saved')).toHaveCount(0);
      expect(await count(page)).toBe(0);
    });
  }

  const endless: SerializableToast[] = [
    { title: 'Error', variant: 'error' },
    { title: 'Error with a duration', variant: 'error', duration: 1000 },
    { title: 'Action', action: 'Undo' },
    { title: 'Infinity', duration: Infinity },
    { title: 'Longer than a timer can wait', duration: Number.MAX_SAFE_INTEGER },
  ];
  for (const options of endless) {
    test(`should not expire: ${options.title}`, async ({ mount, page }) => {
      await mount(<ToasterHarness />);
      await freezeTime(page);
      await show(page, options);
      await page.clock.runFor(100 * LIFE);
      await expect(toast(page, options.title)).toBeVisible();
    });
  }

  test('should take its default duration from the toaster, and its own first', async ({ mount, page }) => {
    await mount(<ToasterHarness duration={10_000} />);
    await freezeTime(page);
    await show(page, { title: 'Default' });
    await show(page, { title: 'Own', duration: 2000 });
    await page.clock.runFor(2000);
    await expect(toast(page, 'Own')).toHaveCount(0);
    await page.clock.runFor(7999);
    await expect(toast(page, 'Default')).toBeVisible();
    await page.clock.runFor(1);
    await expect(toast(page, 'Default')).toHaveCount(0);
  });

  test('should disable the expiry with an infinite duration', async ({ mount, page }) => {
    await mount(<ToasterHarness duration="never" />);
    await freezeTime(page);
    await show(page, { title: 'Saved' });
    await page.clock.runFor(100 * LIFE);
    await expect(toast(page, 'Saved')).toBeVisible();
  });

  const pauses: [name: string, pause: (page: Page) => Promise<void>, resume: (page: Page) => Promise<void>][] = [
    ['hover', (page) => point(page, toast(page, 'Saved')), point],
    ['keyboard focus', (page) => tabIntoToasts(page), (page) => button(page, 'Before').focus()],
    ['a hidden page', (page) => setPageHidden(page, true), (page) => setPageHidden(page, false)],
  ];
  for (const [name, pause, resume] of pauses) {
    test(`should pause every timer on ${name}, and resume with the time left`, async ({ mount, page }) => {
      await mount(<ToasterHarness />);
      await freezeTime(page);
      await show(page, { title: 'Saved' });
      await show(page, { title: 'Sent' });
      // Twice, because the time already spent must add up.
      for (let round = 0; round < 2; round++) {
        await page.clock.runFor(2000);
        await pause(page);
        await page.clock.runFor(10 * LIFE);
        await expect(toast(page, 'Sent')).toBeVisible();
        await resume(page);
      }
      await page.clock.runFor(LIFE - 4000 - 1);
      expect(await titles(page)).toEqual(['Saved', 'Sent']);
      await page.clock.runFor(1);
      await expect(region(page)).toHaveCount(0);
    });
  }

  test('should stay paused when the window, not the toast, loses the focus', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await show(page, { title: 'Saved' });
    await tabIntoToasts(page);
    const target = button(toast(page, 'Saved'), 'Dismiss');
    // What the browser sends when the user goes to another window: the element is still the active one.
    await target.evaluate((element) => element.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    await page.clock.runFor(10 * LIFE);
    await expect(toast(page, 'Saved')).toBeVisible();
  });

  for (const how of ['pointer', 'keyboard'] as const) {
    test(`should not leave the next toasts paused after a dismissal by ${how}`, async ({ mount, page }) => {
      await mount(<ToasterHarness />);
      await freezeTime(page);
      await show(page, { title: 'First' });
      const target = button(toast(page, 'First'), 'Dismiss');
      if (how === 'pointer') await target.click();
      else await press(page, target);
      await expect(region(page)).toHaveCount(0);
      await point(page);
      await show(page, { title: 'Second' });
      await page.clock.runFor(LIFE);
      await expect(toast(page, 'Second')).toHaveCount(0);
    });
  }

  test('should let the next toast expire on time after a dismissal with the mouse', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await show(page, { title: 'First' });
    await show(page, { title: 'Second' });
    // The focus goes through the field, which always matches :focus-visible, more so after a key press.
    await page.getByLabel('Name').click();
    await page.keyboard.type('Draft');
    await button(toast(page, 'First'), 'Dismiss').click();
    await expect(toast(page, 'Second')).toBeFocused();
    await point(page);
    await page.clock.runFor(LIFE - 1);
    await expect(toast(page, 'Second')).toBeVisible();
    await page.clock.runFor(1);
    await expect(toast(page, 'Second')).toHaveCount(0);
    await expect(page.getByLabel('Name')).toBeFocused();
  });

  test('should keep the next toast after a dismissal with the keyboard, while it has the focus', async ({
    mount,
    page,
  }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await show(page, { title: 'First' });
    await show(page, { title: 'Second' });
    await tabIntoToasts(page);
    await page.keyboard.press('Enter');
    await expect(toast(page, 'Second')).toBeFocused();
    await page.clock.runFor(10 * LIFE);
    await expect(toast(page, 'Second')).toBeFocused();
    await button(page, 'Before').focus();
    await page.clock.runFor(LIFE);
    await expect(toast(page, 'Second')).toHaveCount(0);
  });

  test('should pass the focus on when toasts that got it from the mouse expire', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await show(page, { title: 'First' });
    await show(page, { title: 'Second', duration: LIFE + 2000 });
    await page.getByLabel('Name').click();
    await toast(page, 'First').getByText('First').click();
    await expect(toast(page, 'First')).toBeFocused();
    await point(page);
    await page.clock.runFor(LIFE);
    await expect(toast(page, 'First')).toHaveCount(0);
    await expect(toast(page, 'Second')).toBeFocused();
    await page.clock.runFor(2000);
    await expect(toast(page, 'Second')).toHaveCount(0);
    await expect(page.getByLabel('Name')).toBeFocused();
  });

  test('should not restart its timer when the parent renders again', async ({ mount, page }) => {
    const component = await mount(<RenderingToasterHarness />);
    await freezeTime(page);
    await show(page, { title: 'Saved' });
    for (let render = 0; render < 3; render++) {
      await page.clock.runFor(1500);
      await button(component, 'Render').click();
    }
    await page.clock.runFor(LIFE - 4500);
    await expect(toast(page, 'Saved')).toHaveCount(0);
  });
});

test.describe('Toast queue', () => {
  test('should show three toasts, and give the others their whole time once visible', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    const messages = await recordMessages(page);
    await freezeTime(page);
    for (const title of ['A', 'B', 'C', 'D', 'E']) await show(page, { title });
    expect(await titles(page)).toEqual(['A', 'B', 'C']);
    await page.clock.runFor(5000);
    expect(await messages()).toEqual(['status: A', 'status: B', 'status: C']);
    await dismiss(page, 'nothing');
    await button(toast(page, 'B'), 'Dismiss').evaluate((element: HTMLElement) => element.click());
    await expect.poll(() => titles(page)).toEqual(['A', 'C', 'D']);
    await page.clock.runFor(1000);
    // A and C expire. D has five seconds left, and E starts now.
    await expect.poll(() => titles(page)).toEqual(['D', 'E']);
    await page.clock.runFor(4999);
    expect(await titles(page)).toEqual(['D', 'E']);
    await page.clock.runFor(1);
    await expect.poll(() => titles(page)).toEqual(['E']);
    await page.clock.runFor(1000);
    await expect(region(page)).toHaveCount(0);
    expect(await messages()).toEqual(['A', 'B', 'C', 'D', 'E'].map((title) => `status: ${title}`));
  });
});

test.describe('Toast replacement and dismissal', () => {
  test('should replace a toast with the same id in place, with a new message and a new timer', async ({
    mount,
    page,
  }) => {
    await mount(<ToasterHarness />);
    const messages = await recordMessages(page);
    await freezeTime(page);
    await show(page, { id: 'upload', title: 'Uploading', duration: Infinity });
    await show(page, { title: 'Other', duration: Infinity });
    await page.clock.runFor(LIFE);
    expect(await show(page, { id: 'upload', title: 'Uploaded', variant: 'success' })).toBe('upload');
    await expect.poll(() => titles(page)).toEqual(['Uploaded', 'Other']);
    await page.clock.runFor(LIFE - 1);
    await expect(toast(page, 'Uploaded')).toBeVisible();
    expect(await messages()).toEqual(['status: Uploading', 'status: Other', 'status: Uploaded']);
    await page.clock.runFor(1);
    await expect.poll(() => titles(page)).toEqual(['Other']);
  });

  test('should add a new message node when the replacement says the same', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    const messages = await recordMessages(page);
    await show(page, { id: 'copy', title: 'Copied' });
    await expect(live(page, 'status')).toHaveText('Copied');
    await show(page, { id: 'copy', title: 'Copied' });
    await expect.poll(messages).toEqual(['status: Copied', 'status: Copied']);
    await expect(live(page, 'status').locator('p')).toHaveCount(1);
  });

  test('should dismiss one toast by its id, then all of them, queue included', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    const id = await show(page, { title: 'A' });
    for (const title of ['B', 'C', 'D', 'E']) await show(page, { title });
    await dismiss(page, id);
    await expect.poll(() => titles(page)).toEqual(['B', 'C', 'D']);
    await dismiss(page);
    await expect(region(page)).toHaveCount(0);
    expect(await count(page)).toBe(0);
  });

  test('should run the action while its toast is there, then dismiss it', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Invoice deleted', action: 'Undo' });
    await button(page, 'Undo').click();
    await expect(region(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.toastHarness.log)).toEqual(['Undo:1']);
  });

  test('should keep the toast that an action put in place of its own, with the focus', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { id: 'upload', title: 'Not uploaded', variant: 'error', action: 'Retry' });
    await press(page, button(page, 'Retry'));
    await expect(toast(page, 'Uploading')).toBeVisible();
    await expect(button(page, 'Retry')).toHaveCount(0);
    await expect(toast(page, 'Uploading')).toBeFocused();
  });
});

test.describe('Toast focus', () => {
  test('should not move the focus when toasts arrive or expire', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await page.getByLabel('Name').focus();
    await show(page, { title: 'Saved' });
    await show(page, { title: 'Not sent', variant: 'error' });
    await expect(page.getByLabel('Name')).toBeFocused();
    await page.clock.runFor(LIFE);
    await expect(toast(page, 'Saved')).toHaveCount(0);
    await expect(page.getByLabel('Name')).toBeFocused();
  });

  test('should be reached with Tab, action first', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Invoice deleted', action: 'Undo' });
    await button(page, 'Open').focus();
    await pressTab(page);
    await expect(button(page, 'Undo')).toBeFocused();
    await pressTab(page);
    await expect(button(page, 'Dismiss')).toBeFocused();
  });

  for (const strict of [false, true]) {
    test(`should go to the next toast, then back to the page${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      await mount(<ToasterHarness strict={strict} />);
      await expect(button(page, 'Before')).toBeVisible();
      for (const title of ['A', 'B', 'C', 'D']) await show(page, { title, variant: 'error' });
      await page.getByLabel('Name').focus();
      await press(page, button(toast(page, 'C'), 'Dismiss'));
      // D comes from the queue.
      await expect(toast(page, 'D')).toBeFocused();
      await press(page, button(toast(page, 'A'), 'Dismiss'));
      await expect(toast(page, 'B')).toBeFocused();
      await pressTab(page);
      await page.keyboard.press('Enter');
      await expect(toast(page, 'D')).toBeFocused();
      await pressTab(page);
      await page.keyboard.press('Enter');
      await expect(region(page)).toHaveCount(0);
      await expect(page.getByLabel('Name')).toBeFocused();
    });
  }

  test('should go back to the page after the last toast of the list', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    for (const title of ['A', 'B']) await show(page, { title, variant: 'error' });
    await page.getByLabel('Name').focus();
    await press(page, button(toast(page, 'B'), 'Dismiss'));
    await expect(page.getByLabel('Name')).toBeFocused();
    expect(await titles(page)).toEqual(['A']);
  });

  test('should not be lost when the app dismisses the toasts that hold it', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    for (const title of ['A', 'B']) await show(page, { title, variant: 'error' });
    await page.getByLabel('Name').focus();
    await button(toast(page, 'A'), 'Dismiss').focus();
    await dismiss(page);
    await expect(page.getByLabel('Name')).toBeFocused();
  });

  test('should stay where the action moved it', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Imported', action: 'Rename' });
    await show(page, { title: 'Other', variant: 'error' });
    await button(page, 'Before').focus();
    await press(page, button(page, 'Rename'));
    await expect(toast(page, 'Imported')).toHaveCount(0);
    await expect(page.getByLabel('Name')).toBeFocused();
  });
});

test.describe('Toast with a Modal', () => {
  for (const strict of [false, true]) {
    test(`should move into the topmost modal and back${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
      await mount(<ToasterHarness strict={strict} />);
      await expect(button(page, 'Before')).toBeVisible();
      const messages = await recordMessages(page);
      await freezeTime(page);
      await show(page, { title: 'Saved' });
      await show(page, { title: 'Not sent', variant: 'error' });
      await page.clock.runFor(2000);
      const outer = page.getByRole('dialog', { name: 'Outer' });
      const inner = page.getByRole('dialog', { name: 'Inner' });
      const isIn = async (dialog: Locator) => {
        await expect(dialog.getByRole('region', { name: 'Notifications' })).toBeVisible();
        for (const role of ['status', 'alert'] as const) {
          await expect(live(dialog, role)).toHaveCount(1);
          await expect(live(page, role)).toHaveCount(1);
        }
        expect(await titles(page)).toEqual(['Saved', 'Not sent']);
      };

      await button(page, 'Open').click();
      await isIn(outer);
      await button(page, 'Open inner').click();
      await isIn(inner);
      await point(page);
      await page.clock.runFor(1000);
      await page.keyboard.press('Escape');
      await expect(inner).toHaveCount(0);
      await isIn(outer);
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).toHaveCount(0);
      expect(await titles(page)).toEqual(['Saved', 'Not sent']);

      // Three seconds were spent, and no message was added again.
      await page.clock.runFor(2999);
      await expect(toast(page, 'Saved')).toBeVisible();
      await page.clock.runFor(1);
      await expect(toast(page, 'Saved')).toHaveCount(0);
      await expect(toast(page, 'Not sent')).toBeVisible();
      expect((await messages()).sort()).toEqual(['alert: Not sent', 'status: Saved']);
    });
  }

  test('should add the messages of an open modal in the modal, where its buttons work', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await button(page, 'Open').click();
    const dialog = page.getByRole('dialog', { name: 'Outer' });
    await show(page, { title: 'Invoice deleted', action: 'Undo' });
    await expect(live(dialog, 'status')).toHaveText('Invoice deleted');
    await press(page, button(dialog, 'Undo'));
    expect(await page.evaluate(() => window.toastHarness.log)).toEqual(['Undo:1']);
    await expect(region(page)).toHaveCount(0);
    await expect(dialog).toHaveAttribute('data-state', 'open');
  });

  test('should wait for the page when the modal closes with the message', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    const messages = await recordMessages(page);
    // The modal closes until the test ends its animation, however slow the machine is.
    await page.addStyleTag({ content: 'dialog[data-state="closing"] { animation-duration: 60s !important; }' });
    await button(page, 'Open').click();
    const dialog = page.locator('dialog');
    await button(page, 'Delete').click();
    await expect(dialog).toHaveAttribute('data-state', 'closing');
    await page.waitForTimeout(ANNOUNCED);
    expect(await messages()).toEqual([]);
    await dialog.evaluate((element) => element.getAnimations().forEach((animation) => animation.finish()));
    await expect(dialog).toHaveCount(0);
    await expect(live(page, 'status')).toHaveText('Invoice deleted');
    expect(await messages()).toEqual(['status: Invoice deleted']);
  });

  for (const toasterFirst of [false, true]) {
    test(`should let a modal opened by an action return the focus to the page (toaster ${toasterFirst ? 'before' : 'after'} the page)`, async ({
      mount,
      page,
    }) => {
      await mount(<ToasterHarness toasterFirst={toasterFirst} />);
      await show(page, { title: 'Invoice created', action: 'View details' });
      await show(page, { title: 'Other', variant: 'error' });
      await page.getByLabel('Name').focus();
      await press(page, button(page, 'View details'));
      const dialog = page.getByRole('dialog', { name: 'Outer' });
      await expect(dialog.getByRole('heading')).toBeFocused();
      await expect(toast(page, 'Other')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).toHaveCount(0);
      await expect(page.getByLabel('Name')).toBeFocused();
    });
  }

  for (const strict of [false, true]) {
    test(`should let a modal that the app opened while a toast has the focus return it to the page${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      await mount(<ToasterHarness strict={strict} />);
      await expect(button(page, 'Before')).toBeVisible();
      await show(page, { title: 'Not sent', variant: 'error' });
      await page.getByLabel('Name').focus();
      await button(toast(page, 'Not sent'), 'Dismiss').focus();
      await page.evaluate(() => window.toastHarness.openModal());
      const dialog = page.getByRole('dialog', { name: 'Outer' });
      await expect(dialog.getByRole('heading')).toBeFocused();
      await expect(dialog.getByRole('group', { name: 'Not sent' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).toHaveCount(0);
      await expect(toast(page, 'Not sent')).toBeVisible();
      await expect(page.getByLabel('Name')).toBeFocused();
    });
  }

  test('should not keep its timers paused after a modal closed with the focus in a toast', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await freezeTime(page);
    await button(page, 'Open').click();
    await show(page, { title: 'Saved' });
    await point(page);
    await tabIntoToasts(page, 'Delete');
    await page.clock.runFor(10 * LIFE);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(toast(page, 'Saved')).toBeVisible();
    await page.clock.runFor(LIFE);
    await expect(toast(page, 'Saved')).toHaveCount(0);
  });
});

test.describe('Toast on the server, with several stores and roots', () => {
  test('should render only empty regions on the server, and hydrate without an error', async ({ mount, page }) => {
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
          import { createElement as h } from 'react';
          import { renderToString } from 'react-dom/server';
          import { createToastStore, Toaster } from '@grasdouble/lufa_design-system';
          const store = createToastStore();
          const id = store.show({ title: 'From a request' });
          const html = renderToString(h('div', null, h(Toaster, { store })));
          process.stdout.write(JSON.stringify({ id: typeof id, toasts: store.getSnapshot(), html }));
        `,
      ],
      { encoding: 'utf8' }
    );
    const { id, toasts, html } = JSON.parse(output) as { id: string; toasts: unknown[]; html: string };
    expect(id).toBe('string');
    expect(toasts).toEqual([]);
    expect(html.match(/role="[a-z]+"/g)).toEqual(['role="status"', 'role="alert"']);
    // Tags from the start to the end, so no text at all.
    expect(html).toMatch(/^(?:<[^<>]+>)+$/);

    const component = await mount(<ToasterHydrationHarness serverHtml={html} />);
    await expect(toast(page, 'Shown before hydration')).toBeVisible();
    await expect(live(page, 'status')).toHaveText('Shown before hydration');
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
  });

  test('should keep the toasts of two stores apart, without covering any', async ({ mount, page }) => {
    await mount(<TwoStoresHarness />);
    await show(page, { title: 'Message', variant: 'error' });
    await show(page, { title: 'Upload', variant: 'error' }, 'second');
    await expect(region(page, 'Messages').getByRole('group')).toHaveCount(1);
    await expect(region(page, 'Uploads').getByRole('group')).toHaveCount(1);
    await show(page, { title: 'Message 2', description: 'Long text. '.repeat(20), variant: 'error' });
    await expect
      .poll(async () => {
        const lower = (await region(page, 'Messages').boundingBox())!;
        const upper = (await region(page, 'Uploads').boundingBox())!;
        return upper.y + upper.height - lower.y;
      })
      .toBeLessThanOrEqual(1);
    await button(toast(page, 'Upload'), 'Dismiss').click();
    expect([await count(page), await count(page, 'second')]).toEqual([2, 0]);
    await show(page, { title: 'Upload 2', variant: 'error' }, 'second');
    await dismiss(page);
    // Alone again, the second region takes the place of the first.
    await expect
      .poll(async () => {
        const { y, height } = (await region(page, 'Uploads').boundingBox())!;
        return page.viewportSize()!.height - (y + height);
      })
      .toBe(0);
  });

  test('should follow a store and a modal from another React root', async ({ mount, page }) => {
    const component = await mount(<TwoRootsHarness />);
    const root = component.getByTestId('other-root');
    await show(page, { title: 'Saved', variant: 'error' });
    await expect(root.getByRole('group', { name: 'Saved' })).toBeVisible();
    await button(page, 'Open').click();
    const dialog = page.getByRole('dialog', { name: 'Outer' });
    await button(dialog.getByRole('group', { name: 'Saved' }), 'Dismiss').click();
    await expect(region(page)).toHaveCount(0);
    await expect(dialog).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(live(root, 'status')).toHaveCount(1);
  });
});

test.describe('Toast without the Popover API', () => {
  test('should be fixed above the page with the toast z-index, and work', async ({ mount, page }) => {
    await page.evaluate(() => {
      for (const name of ['showPopover', 'hidePopover', 'togglePopover']) {
        Reflect.deleteProperty(HTMLElement.prototype, name);
      }
    });
    await mount(<CoveredPageHarness />);
    await show(page, { title: 'Saved' });
    expect(await region(page).evaluate((element) => element.matches(':popover-open'))).toBe(false);
    await expectStyle(region(page), { position: 'fixed', 'z-index': token('semantic-z-index-toast') });
    await expect(toast(page, 'Saved')).toBeInViewport({ ratio: 1 });
    await button(page, 'Dismiss').click();
    await expect(region(page)).toHaveCount(0);
  });
});

test.describe('Toast appearance', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`should sit at the bottom, at the inline end, in ${dir}`, async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await mount(<StyledPlaceHarness dir={dir} />);
      await show(page, { title: 'Saved', action: 'Undo' });
      const { width, height } = page.viewportSize()!;
      const box = (await region(page).boundingBox())!;
      expect(box.y + box.height).toBeCloseTo(height, 0);
      expect(dir === 'ltr' ? width - (box.x + box.width) : box.x).toBeCloseTo(0, 0);
      await expectStyle(region(page), { width: token('component-popover-max-width') });
      const text = (await button(page, 'Undo').boundingBox())!;
      const close = (await button(page, 'Dismiss').boundingBox())!;
      expect(close.x > text.x).toBe(dir === 'ltr');
    });
  }

  test('should not block the page around its toasts', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Saved' });
    const box = (await region(page).boundingBox())!;
    const isRegion = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('section') !== null,
      [box.x + 2, box.y + 2]
    );
    expect(isRegion).toBe(false);
  });

  test('should not inherit the text styles of the place that holds it', async ({ mount, page }) => {
    await mount(<StyledPlaceHarness />);
    await show(page, { title: 'Saved', description: 'In your drafts.' });
    await expectStyle(toast(page, 'Saved').getByText('In your drafts.'), {
      'font-family': token('core-typography-body-font-family'),
      'text-align': 'start',
      cursor: 'auto',
      'font-size': token('semantic-typography-body-default'),
      'font-weight': token('semantic-typography-font-weight-normal'),
      'line-height': token('semantic-typography-body-line-height'),
      'letter-spacing': 'normal',
      'text-transform': 'none',
      'white-space': 'normal',
    });
  });

  test('should follow the theme and mode of the subtree that holds it', async ({ mount, page }) => {
    await mount(<StyledPlaceHarness themed />);
    await show(page, { title: 'Saved' });
    const read = (locator: Locator) =>
      locator.evaluate((element) =>
        getComputedStyle(element).getPropertyValue('--lufa-component-alert-variant-info-background')
      );
    const inside = await read(toast(page, 'Saved'));
    expect(inside).toBe(await read(page.getByTestId('place')));
    expect(inside).not.toBe(await read(page.locator('html')));
  });

  for (const variant of ['info', 'success', 'warning', 'error'] as const) {
    test(`should draw the ${variant} tone, on its action too`, async ({ mount, page }) => {
      await mount(<ToasterHarness />);
      await show(page, { title: 'Title', variant, action: 'Undo' });
      const color = token(`component-alert-variant-${variant}-text`);
      await expectStyle(toast(page, 'Title'), {
        'background-color': token(`component-alert-variant-${variant}-background`),
        color,
        border: `${token('semantic-ui-border-width-thin')} solid ${color}`,
        'box-shadow': token('semantic-ui-shadow-large'),
      });
      await expectStyle(button(page, 'Undo'), { color });
      await button(page, 'Undo').hover();
      await expectStyle(button(page, 'Undo'), { color });
    });
  }

  test('should be info by default', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Title' });
    await expectStyle(toast(page, 'Title'), {
      'background-color': token('component-alert-variant-info-background'),
    });
  });

  test('should wrap long text and scroll tall toasts, without overflow at 320px', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 256 });
    await mount(<ToasterHarness />);
    for (const title of ['First', 'Averyvery'.repeat(12), 'Last']) {
      await show(page, { title, description: 'Several lines of text. '.repeat(8), action: 'Undo' });
    }
    const box = (await region(page).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.height).toBeLessThanOrEqual(256);
    expect(await region(page).evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    for (const item of await region(page).getByRole('group').all()) {
      const { x, width } = (await item.boundingBox())!;
      expect(x).toBeGreaterThan(0);
      expect(x + width).toBeLessThan(320);
      expect(await item.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    for (const title of ['First', 'Last']) {
      await button(toast(page, title), 'Dismiss').focus();
      await expect(button(toast(page, title), 'Dismiss')).toBeInViewport({ ratio: 1 });
    }
  });

  test('should have targets of at least 24px', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await show(page, { title: 'Invoice deleted', action: 'Undo' });
    for (const target of await region(page).getByRole('button').all()) {
      const { width, height } = (await target.boundingBox())!;
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
  });

  test('should slide in once, not again when it moves into a modal', async ({ mount, page }) => {
    await mount(<ToasterHarness />);
    await page.evaluate(() => {
      document.addEventListener('animationstart', ({ target, animationName }) => {
        if (target instanceof Element && target.closest('section')) window.toastHarness.log.push(animationName);
      });
    });
    const started = () => page.evaluate(() => window.toastHarness.log.length);
    await show(page, { title: 'Saved', variant: 'error' });
    await expect.poll(started).toBe(1);
    await button(page, 'Open').click();
    await expect(page.getByRole('dialog').getByRole('region', { name: 'Notifications' })).toBeVisible();
    await page.waitForTimeout(ANNOUNCED);
    expect(await started()).toBe(1);
  });

  test('should appear without any animation with reduced motion', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mount(<ToasterHarness />);
    await show(page, { title: 'Saved' });
    await expect(toast(page, 'Saved')).toHaveCSS('animation-name', 'none');
    await expect(toast(page, 'Saved').locator('..')).toHaveCSS('animation-name', 'none');
  });

  test('should keep its edge and focus rings in forced colors', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await mount(<ToasterHarness />);
    await show(page, { title: 'A', variant: 'error' });
    await show(page, { title: 'B', action: 'Undo' });
    await expect(toast(page, 'A')).toHaveCSS('border-top-style', 'solid');
    expect(await paintedContrast(toast(page, 'A'), 'border-top-color', 'own')).toBeGreaterThanOrEqual(UI_CONTRAST);
    await press(page, button(toast(page, 'A'), 'Dismiss'));
    await expect(toast(page, 'B')).toBeFocused();
    await expect(toast(page, 'B')).toHaveCSS('outline', /solid 2px$/);
    await pressTab(page);
    await expect(button(page, 'Undo')).toHaveCSS('outline', /solid 2px$/);
  });
});

test.describe('Toast contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(<ToasterHarness duration="never" />);
    await show(page, { title: 'Invoice deleted', description: 'It was a draft.', action: 'Undo' });
    await show(page, { title: 'Saved', description: 'In your drafts.', variant: 'success' });
    await show(page, { title: 'Not sent', description: 'You are offline.', variant: 'error', action: 'Retry' });
    await expect(live(page, 'alert')).not.toBeEmpty();
    await expectAccessibleInEveryMode(page);
    await dismiss(page);
    await show(page, { title: 'Almost full', description: '1 GB left.', variant: 'warning', action: 'Undo' });
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show the edges, icons and focus rings in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      await mount(<ToasterHarness />);
      for (const variant of ['info', 'success', 'warning', 'error'] as const) {
        await show(page, { title: 'Leaving', action: 'Undo' });
        await show(page, { title: variant, variant, action: 'Undo' });
        const item = toast(page, variant);
        const ratios = {
          edge: await paintedContrast(item, 'border-top-color', 'own'),
          icon: await paintedContrast(button(item, 'Dismiss'), 'color', 'surrounding'),
        };
        // The toast itself receives the focus when the one before it is dismissed.
        await press(page, button(toast(page, 'Leaving'), 'Dismiss'));
        const rings: Record<string, Locator> = {
          toast: item,
          action: button(item, 'Undo'),
          dismiss: button(item, 'Dismiss'),
        };
        for (const [name, target] of Object.entries(rings)) {
          await expect(target).toBeFocused();
          await expect(target).toHaveCSS('outline-style', 'solid');
          const ring = await paintedContrast(target, 'outline-color', name === 'toast' ? 'own' : 'surrounding');
          expect.soft(ring, `${variant} ${name} ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
          await pressTab(page);
        }
        for (const [name, ratio] of Object.entries(ratios)) {
          expect.soft(ratio, `${variant} ${name}`).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
        await dismiss(page);
        await expect(region(page)).toHaveCount(0);
      }
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 720 });
    await mount(<ToastVariantsHarness />);
    await expect(page.getByRole('region').getByRole('group')).toHaveCount(4);
    await expect(page).toHaveScreenshot('toast-all-variants.png');
  });
});
