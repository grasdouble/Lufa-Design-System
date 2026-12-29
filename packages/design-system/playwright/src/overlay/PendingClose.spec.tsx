/**
 * A press on the trigger right after the browser closed the popup - Playwright Component Tests
 *
 * The browser hides a popup at once, and sends its `toggle` event later. These tests press the trigger
 * in between, in the same task, so the result never depends on the speed of the machine.
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import type { Kind } from './PendingClose.harness';
import { failOnReactErrors, isOpen, press } from '../support/overlay';
import {
  DisconnectedHarness,
  OnFocusHarness,
  PendingCloseHarness,
  ToastOnFocusHarness,
  TooltipTriggerHarness,
} from './PendingClose.harness';

type Page = ReturnType<MountResult['page']>;
type Press = 'Enter' | 'ArrowDown' | 'ArrowUp' | 'pointer' | 'click';
type Close = 'Escape' | 'hidePopover()';

const PRESSES = {
  Popover: ['Enter', 'pointer', 'click'],
  DropdownMenu: ['Enter', 'ArrowDown', 'ArrowUp', 'pointer', 'click'],
} as const satisfies Record<Kind, readonly Press[]>;
const CLOSES = ['Escape', 'hidePopover()'] as const satisfies readonly Close[];

/**
 * Closes the open popup, then presses its trigger before the component receives the `toggle` event.
 * After Escape, the press comes from a listener of the window, which that event reaches first.
 */
async function closeAndPress(page: Page, close: Close, pressed: Press): Promise<void> {
  // The event of the opening must be over.
  await page.waitForTimeout(100);
  await page.evaluate(
    ([close, pressed]) => {
      const trigger = document.querySelector<HTMLElement>('[aria-haspopup]')!;
      const pressTrigger = () => {
        const send = (event: Event) => trigger.dispatchEvent(event);
        const init = { bubbles: true, cancelable: true };
        if (pressed === 'pointer') {
          send(new PointerEvent('pointerdown', init));
          send(new PointerEvent('pointerup', init));
          send(new MouseEvent('click', { ...init, detail: 1 }));
        } else if (pressed === 'click') {
          trigger.click();
        } else if (send(new KeyboardEvent('keydown', { ...init, key: pressed })) && pressed === 'Enter') {
          trigger.click();
        }
      };
      if (close === 'Escape') window.addEventListener('toggle', pressTrigger, { capture: true, once: true });
      else {
        document.querySelector<HTMLElement>('[popover]')!.hidePopover();
        pressTrigger();
      }
    },
    [close, pressed] as const
  );
  if (close === 'Escape') await page.keyboard.press('Escape');
  // Long enough for a late `toggle` event to close what the press has opened.
  await page.waitForTimeout(100);
}

for (const kind of ['Popover', 'DropdownMenu'] as const) {
  test.describe(`${kind} closed by the browser, before its toggle event`, () => {
    failOnReactErrors();

    for (const parent of ['uncontrolled', 'uncontrolled in StrictMode', 'controlled'] as const) {
      for (const close of CLOSES) {
        for (const pressed of PRESSES[kind]) {
          test(`should open again: ${parent}, ${close}, ${pressed}`, async ({ mount, page }) => {
            const component = await mount(<PendingCloseHarness kind={kind} parent={parent} />);
            await press(page, component.getByRole('button', { name: 'Trigger' }));
            await expect(component.locator('[popover]')).toBeVisible();

            await closeAndPress(page, close, pressed);

            await expect(component.getByTestId('log')).toHaveText('open:trigger close:dismiss open:trigger');
            await expect(component.locator('[popover]')).toHaveCount(1);
            expect(await isOpen(component.locator('[popover]'))).toBe(true);
            const focused = pressed === 'ArrowUp' ? 'Last' : 'First';
            await expect(
              kind === 'Popover'
                ? component.getByRole('dialog', { name: 'Popup' })
                : component.getByRole('menuitem', { name: focused })
            ).toBeFocused();
          });
        }
      }
    }

    for (const close of CLOSES) {
      test(`should be closed by the press when its parent had refused: ${close}`, async ({ mount, page }) => {
        const component = await mount(<PendingCloseHarness kind={kind} parent="refuses dismiss" />);
        const trigger = component.getByRole('button', { name: 'Trigger' });
        await press(page, trigger);
        await expect(component.locator('[popover]')).toBeVisible();

        await closeAndPress(page, close, 'click');

        // Still open after the refusal, so the press closes it
        await expect(component.getByTestId('log')).toHaveText('open:trigger close:dismiss close:trigger');
        await expect(component.locator('[popover]')).toHaveCount(0);
        await expect(trigger).toBeFocused();
      });
    }

    for (const link of [false, true]) {
      test(`should close, and not open again, by a real press on ${link ? 'a link' : 'a button'}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(<PendingCloseHarness kind={kind} parent="uncontrolled" link={link} />);
        const trigger = component.getByRole(link ? 'link' : 'button', { name: 'Trigger' });
        for (let count = 1; count <= 3; count++) {
          await trigger.click();
          await expect(component.locator('[popover]')).toBeVisible();
          await trigger.click();
          await page.waitForTimeout(100);
          await expect(component.locator('[popover]')).toHaveCount(0);
        }
        // A link has no `popovertarget`: the browser may close the popup itself, as for a press outside
        await expect(component.getByTestId('log')).toHaveText(/^(open:trigger close:(trigger|dismiss) ?){3}$/);
      });
    }
  });
}

/** Fails a test when an exception leaves a component or a listener. */
function failOnUncaughtErrors(): void {
  const errors: string[] = [];
  test.beforeEach(({ page }) => {
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));
}

/**
 * The browser gives the focus back while it still closes the popup, and refuses to show any popover until
 * it has finished. Only a script can press the trigger or open the popup at that moment.
 */
for (const kind of ['Popover', 'DropdownMenu'] as const) {
  test.describe(`${kind} opened while the browser closes it`, () => {
    failOnReactErrors();
    failOnUncaughtErrors();

    /** React and the screen say the same. Returns whether the popup is open. */
    const expectAgreement = async (page: Page, component: MountResult, parent: string): Promise<boolean> => {
      // Longer than the late events and the timers.
      await page.waitForTimeout(150);
      const trigger = component.getByRole('button', { name: 'Trigger' });
      const surface = component.locator('[popover]');
      const isExpanded = (await trigger.getAttribute('aria-expanded')) === 'true';
      expect(await surface.count(), 'rendered as announced').toBe(isExpanded ? 1 : 0);
      if (isExpanded) expect(await isOpen(surface), 'shown as announced').toBe(true);
      if (parent !== 'uncontrolled') await expect(component.getByTestId('open')).toHaveText(String(isExpanded));
      return isExpanded;
    };

    const scripts = [
      ['a focusin listener that clicks', undefined, ['uncontrolled', 'controlled', 'refuses to close']],
      ['a beforetoggle listener that clicks', undefined, ['uncontrolled', 'controlled', 'refuses to close']],
      ['an onFocus that clicks', 'click', ['uncontrolled', 'controlled', 'refuses to close']],
      ['an onFocus that sets open to true', 'setOpen(true)', ['controlled', 'refuses to close']],
    ] as const;
    for (const [script, onFocus, parents] of scripts) {
      for (const parent of parents) {
        for (const strict of [false, true]) {
          test(`should survive ${script}: ${parent}${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
            const component = await mount(
              <OnFocusHarness kind={kind} parent={parent} onFocus={onFocus} strict={strict} />
            );
            const trigger = component.getByRole('button', { name: 'Trigger' });
            await press(page, trigger);
            await expect(component.locator('[popover]')).toBeVisible();
            expect(await expectAgreement(page, component, parent)).toBe(true);
            await page.evaluate((script) => {
              document.body.dataset.armed = '';
              const trigger = document.querySelector<HTMLElement>('[aria-haspopup]')!;
              const surface = document.querySelector<HTMLElement>('[popover]')!;
              if (script.includes('focusin'))
                trigger.addEventListener('focusin', () => trigger.click(), { once: true });
              if (script.includes('beforetoggle'))
                surface.addEventListener('beforetoggle', () => trigger.click(), { once: true });
            }, script);

            await page.keyboard.press('Escape');
            const isStillOpen = await expectAgreement(page, component, parent);
            if (parent === 'refuses to close') expect(isStillOpen).toBe(true);

            // The rest of the page still works, and closes the popup if it can.
            await component.getByRole('button', { name: 'Count' }).click();
            await expect(component.getByRole('button', { name: 'Count 1' })).toBeVisible();
            expect(await expectAgreement(page, component, parent)).toBe(parent === 'refuses to close');

            // So does a real press on the trigger.
            await page.evaluate(() => delete document.body.dataset.armed);
            await trigger.click();
            expect(await expectAgreement(page, component, parent)).toBe(true);
          });
        }
      }
    }

    for (const refuses of [false, true]) {
      test(`should survive a tooltip opened by the focus${refuses ? ', that refuses to close' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(<TooltipTriggerHarness kind={kind} refuses={refuses} />);
        const trigger = component.getByRole('button', { name: 'Trigger' });
        const popup = component.locator('[popover="auto"]');
        for (let count = 1; count <= 2; count++) {
          await press(page, trigger);
          await expect(popup).toBeVisible();
          await page.keyboard.press('Escape');
          await page.waitForTimeout(150);
          await expect(popup).toHaveCount(0);
          await expect(component.getByTestId('open')).toHaveText('true');
          expect(await isOpen(component.locator('[popover="manual"]'))).toBe(true);
        }
      });
    }

    test('should survive the close of a popover of the page, as the first popup shown', async ({ mount, page }) => {
      const component = await mount(<OnFocusHarness kind={kind} parent="controlled" onFocus="click" strict={false} />);
      const trigger = component.getByRole('button', { name: 'Trigger' });
      await trigger.focus();
      await page.evaluate(() => {
        const popover = document.createElement('div');
        popover.popover = 'auto';
        popover.id = 'page-popover';
        popover.innerHTML = '<button autofocus>Inside</button>';
        document.body.append(popover);
        popover.showPopover();
        document.body.dataset.armed = '';
      });
      await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused();

      await page.keyboard.press('Escape');
      await expect(page.locator('#page-popover')).toBeHidden();
      await expectAgreement(page, component, 'controlled');
      await expect(page.locator('body > div[dir=rtl]'), 'no sample left in the page').toHaveCount(0);

      await page.evaluate(() => delete document.body.dataset.armed);
      if (!(await component.locator('[popover]').count())) await trigger.click();
      expect(await expectAgreement(page, component, 'controlled')).toBe(true);
    });

    test('should ask to close once when it can never show', async ({ mount, page }) => {
      const component = await mount(<DisconnectedHarness kind={kind} />);
      await page.waitForTimeout(300);
      await expect(component.getByTestId('requests')).toHaveText('1');
    });
  });
}

test.describe('Toaster shown while the browser closes a popup', () => {
  failOnReactErrors();
  failOnUncaughtErrors();

  for (const strict of [false, true]) {
    test(`should show the toast above the page${strict ? ' in StrictMode' : ''}`, async ({ mount, page }) => {
      const component = await mount(<ToastOnFocusHarness strict={strict} />);
      const trigger = component.getByRole('button', { name: 'Trigger' });
      await press(page, trigger);
      await expect(component.getByRole('dialog')).toBeVisible();
      await page.evaluate(() => (document.body.dataset.armed = ''));

      await page.keyboard.press('Escape');
      // Not its message in the live region, which can already be there.
      await expect(component.getByRole('group', { name: 'Closed' })).toBeVisible();
      await page.waitForTimeout(100);
      await expect(component.getByRole('dialog')).toHaveCount(0);
      expect(await isOpen(component.locator('section'))).toBe(true);

      await press(page, trigger);
      await expect(component.getByRole('dialog')).toBeVisible();
    });
  }
});
