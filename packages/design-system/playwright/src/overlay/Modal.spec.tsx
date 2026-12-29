import { execFileSync } from 'node:child_process';
import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Button, Modal } from '@grasdouble/lufa_design-system';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyle, token } from '../support/styles';
import {
  BusyModalHarness,
  ControlledModalHarness,
  DeletedRowHarness,
  FormModalHarness,
  GuardedTriggerHarness,
  LongModalHarness,
  ModalHydrationHarness,
  ModalVariantsHarness,
  NativePropsHarness,
  NestedModalHarness,
  OverlappingModalsHarness,
  StrictEffectHarness,
  UncontrolledModalHarness,
  UnmountedModalHarness,
} from './Modal.harness';

type Page = ReturnType<MountResult['page']>;
type Locator = ReturnType<MountResult['locator']>;

/** The box drawn in the dialog, which itself covers the viewport and draws the backdrop. */
const panel = (dialog: Locator) => dialog.locator('> div').first();
const isModal = (dialog: Locator) => dialog.evaluate((element) => element.matches(':modal'));
const rootOverflow = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).overflowY);

/** Activates a button with the keyboard, which also focuses it in Safari. */
async function press(page: Page, button: Locator) {
  await button.focus();
  await page.keyboard.press('Enter');
}

/** A point of the backdrop, beside the panel, at the default viewport size. */
const BACKDROP = { x: 20, y: 20 };

/** What React reports in the console: invalid nesting, missing keys, updates it could not apply. */
const reactErrors: string[] = [];
test.beforeEach(({ page }) => {
  reactErrors.length = 0;
  page.on('console', (message) => {
    if (message.type() === 'error') reactErrors.push(message.text());
  });
});
test.afterEach(() => expect(reactErrors).toEqual([]));

test.describe('Modal name and structure', () => {
  test('should render only its trigger while closed', async ({ mount }) => {
    const component = await mount(<UncontrolledModalHarness />);
    await expect(component.locator('dialog')).toHaveCount(0);
    await expect(component.getByRole('button', { name: 'Terms' })).toHaveAttribute('aria-haspopup', 'dialog');
  });

  test('should be a modal dialog named by its title, with a close button', async ({ mount }) => {
    const component = await mount(<UncontrolledModalHarness defaultOpen />);
    const dialog = component.getByRole('dialog', { name: 'Terms of use' });
    await expect(dialog).toBeVisible();
    expect(await isModal(dialog)).toBe(true);
    await expect(dialog.getByRole('heading', { level: 2, name: 'Terms of use' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeVisible();
    await expect(dialog).not.toHaveAttribute('aria-describedby');
    // A header or a footer element outside a section would be a page landmark.
    await expect(dialog.getByRole('banner')).toHaveCount(0);
    await expect(dialog.getByRole('contentinfo')).toHaveCount(0);
  });

  test('should keep its name when the title is hidden, and translate the close button', async ({ mount }) => {
    const component = await mount(<UncontrolledModalHarness defaultOpen hideTitle closeLabel="Fermer" />);
    const dialog = component.getByRole('dialog', { name: 'Terms of use' });
    await expect(dialog).toBeVisible();
    expect((await dialog.getByRole('heading').boundingBox())!.width).toBeLessThanOrEqual(1);
    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeVisible();
  });

  test('should link the description of an alert dialog', async ({ mount }) => {
    const component = await mount(<DeletedRowHarness />);
    await component.getByRole('button', { name: 'Delete Invoice 1' }).click();
    const dialog = component.getByRole('alertdialog', { name: 'Delete Invoice 1?' });
    await expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    await expect(dialog.getByText('This cannot be undone.')).toBeVisible();
  });

  test('should give its element to the ref, and native props to the dialog', async ({ mount, page }) => {
    const component = await mount(<NativePropsHarness />);
    await component.getByRole('button', { name: 'Open' }).click();
    const dialog = component.getByTestId('dialog');
    await expect(dialog).toHaveJSProperty('tagName', 'DIALOG');
    await expect(dialog).toHaveAttribute('id', 'native');
    await expect(dialog).toHaveClass(/consumer/);
    await expect(dialog).toHaveCSS('opacity', '0.9');
    await panel(dialog).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(component.getByTestId('events')).toHaveText('pointerdown:ref click:ref cancel:ref');
  });
});

test.describe('Modal opening and closing', () => {
  test('should open from its trigger with the pointer, Enter and Space', async ({ mount, page }) => {
    const component = await mount(<UncontrolledModalHarness />);
    const trigger = component.getByRole('button', { name: 'Terms' });
    const open: (() => Promise<void>)[] = [
      () => trigger.click(),
      () => page.keyboard.press('Enter'),
      () => page.keyboard.press('Space'),
    ];
    for (const activate of open) {
      await activate();
      await expect(component.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(component.locator('dialog')).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  });

  const ways: [reason: string, close: (page: Page, dialog: Locator) => Promise<void>][] = [
    ['escape', (page) => page.keyboard.press('Escape')],
    ['close-button', (_, dialog) => dialog.getByRole('button', { name: 'Close' }).click()],
    ['backdrop', (page) => page.mouse.click(BACKDROP.x, BACKDROP.y)],
    ['form', (_, dialog) => dialog.getByRole('button', { name: 'Save' }).click()],
  ];

  for (const strict of [false, true]) {
    for (const [reason, close] of ways) {
      test(`should close by ${reason}, report it once and return the focus${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(<ControlledModalHarness strict={strict} />);
        const opener = component.getByRole('button', { name: 'Edit' });
        await press(page, opener);
        const dialog = component.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await expect(component.getByTestId('log')).toBeEmpty();
        await close(page, dialog);
        await expect(component.locator('dialog')).toHaveCount(0);
        await expect(opener).toBeFocused();
        await expect(component.getByTestId('log')).toHaveText(`close:${reason}`);
        expect(await rootOverflow(page)).toBe('visible');
      });

      test(`should stay modal when its parent refuses a close by ${reason}${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(
          <ControlledModalHarness strict={strict} refuse={['escape', 'close-button', 'backdrop', 'form']} />
        );
        await component.getByRole('button', { name: 'Edit' }).click();
        const dialog = component.getByRole('dialog');
        // Twice: the browser does not let a page prevent two Escape presses in a row.
        for (const log of [`close:${reason}`, `close:${reason} close:${reason}`]) {
          await close(page, dialog);
          await expect(component.getByTestId('log')).toHaveText(log);
          await expect.poll(() => isModal(dialog)).toBe(true);
          await expect(dialog).toHaveAttribute('data-state', 'open');
          expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
          expect(await rootOverflow(page)).toBe('hidden');
        }
      });
    }
  }

  test('should report one close when the close button is pressed twice', async ({ mount }) => {
    const component = await mount(<UncontrolledModalHarness defaultOpen />);
    await component.getByRole('button', { name: 'Close' }).evaluate((element: HTMLElement) => {
      element.click();
      requestAnimationFrame(() => element.click());
    });
    await expect(component.locator('dialog')).toHaveCount(0);
    await expect(component.getByTestId('log')).toHaveText('close:close-button');
  });

  test('should keep the click handler of the trigger, which can prevent the opening', async ({ mount }) => {
    const component = await mount(<GuardedTriggerHarness />);
    await component.getByRole('button', { name: 'Open' }).click();
    await expect(component.getByTestId('clicks')).toHaveText('1');
    await expect(component.locator('dialog')).toHaveCount(0);
    await component.getByRole('button', { name: 'Unlock' }).click();
    await component.getByRole('button', { name: 'Open' }).click();
    await expect(component.getByTestId('clicks')).toHaveText('2');
    await expect(component.getByRole('dialog')).toBeVisible();
  });

  test('should ignore the cancel event of a file input in its content', async ({ mount }) => {
    const component = await mount(<FormModalHarness />);
    await component.getByRole('button', { name: 'Rename' }).click();
    const prevented = await component
      .getByLabel('Picture')
      .evaluate((input) => !input.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true })));
    expect(prevented).toBe(false);
    await expect(component.getByRole('dialog')).toHaveAttribute('data-state', 'open');
  });

  test('should submit a form from a button of the footer', async ({ mount, page }) => {
    const component = await mount(<FormModalHarness />);
    await component.getByRole('button', { name: 'Rename' }).click();
    await page.keyboard.type('Report');
    await component.getByRole('button', { name: 'Save' }).click();
    await expect(component.getByTestId('submitted')).toHaveText('Report');
    await expect(component.locator('dialog')).toHaveCount(0);
  });
});

test.describe('Modal backdrop', () => {
  const drags = [
    { name: 'from the content to the backdrop', from: 'content', to: 'backdrop' },
    { name: 'from the backdrop to the content', from: 'backdrop', to: 'content' },
    { name: 'inside the content', from: 'content', to: 'content' },
  ] as const;
  for (const { name, from, to } of drags) {
    test(`should not close on a press ${name}`, async ({ mount, page }) => {
      const component = await mount(<UncontrolledModalHarness defaultOpen />);
      const dialog = component.getByRole('dialog');
      const text = (await dialog.getByText('Read them').boundingBox())!;
      const points = { backdrop: BACKDROP, content: { x: text.x + 5, y: text.y + 5 } };
      await page.mouse.move(points[from].x, points[from].y);
      await page.mouse.down();
      await page.mouse.move(points[to].x, points[to].y, { steps: 3 });
      await page.mouse.up();
      await expect(dialog).toHaveAttribute('data-state', 'open');
      await expect(component.getByTestId('log')).toBeEmpty();
      // The same page closes on a real press of the backdrop, so the events above were received.
      await page.mouse.click(BACKDROP.x, BACKDROP.y);
      await expect(component.getByTestId('log')).toHaveText('close:backdrop');
    });
  }

  // The browser reports the click of a key press at the corner of the viewport, over the backdrop.
  const earlier: [name: string, log: string, act: (page: Page, dialog: Locator) => Promise<void>][] = [
    ['a refused press on it', 'close:backdrop ', (page) => page.mouse.click(BACKDROP.x, BACKDROP.y)],
    [
      'a press on it released in the content',
      '',
      async (page, dialog) => {
        const title = (await dialog.getByRole('heading').boundingBox())!;
        await page.mouse.move(BACKDROP.x, BACKDROP.y);
        await page.mouse.down();
        await page.mouse.move(title.x + 5, title.y + 5, { steps: 3 });
        await page.mouse.up();
      },
    ],
  ];
  for (const [name, log, act] of earlier) {
    test(`should not take a key press in the content for a press on the backdrop after ${name}`, async ({
      mount,
      page,
    }) => {
      const component = await mount(<ControlledModalHarness refuse={['backdrop']} />);
      await component.getByRole('button', { name: 'Edit' }).click();
      const dialog = component.getByRole('dialog');
      await act(page, dialog);
      await expect(component.getByTestId('log')).toHaveText(log.trim());
      await press(page, dialog.getByRole('button', { name: 'Save' }));
      await expect(component.locator('dialog')).toHaveCount(0);
      await expect(component.getByTestId('log')).toHaveText(`${log}close:form`);
    });
  }
});

test.describe('Modal focus', () => {
  // Safari on macOS only goes through buttons and links with Option+Tab, unless the user changed that setting.
  const tabKey = (browserName: string) =>
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

  /** Presses Tab around the whole page, and lists what receives the focus. */
  async function tabThrough(page: Page, key: string) {
    const visited = new Set<string>();
    for (let count = 0; count < 8; count++) {
      await page.keyboard.press(key);
      visited.add(
        await page.evaluate(() => {
          const active = document.activeElement!;
          if (active === document.body) return 'browser';
          if (active.matches('dialog')) return 'dialog';
          return active.closest('dialog') ? (active.getAttribute('aria-label') ?? active.textContent) : 'page';
        })
      );
    }
    return [...visited].sort();
  }

  test('should focus its title, and keep the keyboard out of the page', async ({ mount, page, browserName }) => {
    const component = await mount(<UncontrolledModalHarness />);
    await component.getByRole('button', { name: 'Terms' }).click();
    await expect(component.getByRole('dialog').getByRole('heading')).toBeFocused();
    const visited = await tabThrough(page, tabKey(browserName));
    // The browser chooses whether its own controls and the dialog element are tab stops.
    expect(visited.filter((name) => !['browser', 'dialog'].includes(name))).toEqual(['Accept', 'Close', 'Details']);
  });

  test('should draw the focus ring around its panel when the dialog itself is focused', async ({
    mount,
    page,
    browserName,
  }) => {
    const component = await mount(<UncontrolledModalHarness />);
    await component.getByRole('button', { name: 'Terms' }).click();
    const dialog = component.getByRole('dialog');
    for (let count = 0; count < 8; count++) {
      await page.keyboard.press(tabKey(browserName));
      if (await dialog.evaluate((element) => element === document.activeElement)) break;
    }
    const isStop = await dialog.evaluate((element) => element === document.activeElement);
    test.skip(!isStop, 'This browser does not make a dialog element a tab stop.');
    // Around the dialog, which covers the viewport, it would be out of sight.
    await expectStyle(panel(dialog), {
      outline: `${token('component-shared-focus-outline-width')} solid ${token('component-shared-focus-outline-color')}`,
    });
    await expect(dialog).toHaveCSS('outline-style', 'none');
  });

  test('should focus the element of initialFocusRef', async ({ mount }) => {
    const component = await mount(<FormModalHarness />);
    await component.getByRole('button', { name: 'Rename' }).click();
    await expect(component.getByRole('textbox', { name: 'Name' })).toBeFocused();
  });

  test('should return to the trigger, not to returnFocusRef, when the trigger is still there', async ({
    mount,
    page,
  }) => {
    const component = await mount(<DeletedRowHarness />);
    await component.getByRole('button', { name: 'Delete Invoice 1' }).click();
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    await expect(component.getByRole('button', { name: 'Delete Invoice 1' })).toBeFocused();
  });

  test('should focus returnFocusRef when the trigger was removed with the modal', async ({ mount }) => {
    const component = await mount(<DeletedRowHarness />);
    await component.getByRole('button', { name: 'Delete Invoice 1' }).click();
    await component.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(component.getByRole('button', { name: 'Delete Invoice 1' })).toHaveCount(0);
    await expect(component.getByRole('heading', { name: 'Invoices' })).toBeFocused();
  });
});

test.describe('Modal lifecycle', () => {
  // Without this, the tests in StrictMode would pass whatever the component does.
  test('should be tested with a StrictMode that repeats the effects', async ({ mount, page }) => {
    await mount(<StrictEffectHarness />);
    await expect(page.getByTestId('runs')).toHaveText('2');
  });

  for (const strict of [false, true]) {
    test(`should stay open, focused and silent after mounting open${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      const component = await mount(<UncontrolledModalHarness strict={strict} defaultOpen />);
      const dialog = component.getByRole('dialog');
      // Lets a stale close event of a repeated effect arrive.
      await page.waitForTimeout(100);
      expect(await isModal(dialog)).toBe(true);
      await expect(dialog.getByRole('heading')).toBeFocused();
      await expect(component.getByTestId('log')).toBeEmpty();
    });

    test(`should release the page and the focus when unmounted open${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      const component = await mount(<UnmountedModalHarness strict={strict} />);
      const opener = component.getByRole('button', { name: 'Show' });
      // Twice, so that a lock or a stack entry left behind would show.
      for (let round = 0; round < 2; round++) {
        await press(page, opener);
        await expect(component.getByRole('dialog')).toBeVisible();
        expect(await rootOverflow(page)).toBe('hidden');
        await component.getByRole('button', { name: 'Leave' }).click();
        await expect(component.locator('dialog')).toHaveCount(0);
        expect(await rootOverflow(page)).toBe('visible');
        await expect(opener).toBeFocused();
      }
      await component.getByRole('button', { name: 'Other' }).click();
      await page.keyboard.press('Escape');
      await expect(component.locator('dialog')).toHaveCount(0);
      expect(await rootOverflow(page)).toBe('visible');
    });
  }

  test('should not be rendered on the server, and open after hydration without an error', async ({ mount }) => {
    const serverHtml = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
          import { createElement as h } from 'react';
          import { renderToString } from 'react-dom/server';
          import { Button, Modal } from '@grasdouble/lufa_design-system';
          process.stdout.write(renderToString(
            h('div', null, h(Modal, { defaultOpen: true, trigger: h(Button, null, 'Terms'), title: 'Terms of use' }, 'Content'))
          ));
        `,
      ],
      { encoding: 'utf8' }
    );
    expect(serverHtml).toContain('Terms</span></button></div>');
    expect(serverHtml).not.toContain('<dialog');

    const component = await mount(<ModalHydrationHarness serverHtml={serverHtml} />);
    const dialog = component.getByRole('dialog', { name: 'Terms of use' });
    await expect(dialog).toBeVisible();
    expect(await isModal(dialog)).toBe(true);
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
  });
});

test.describe('Nested modals', () => {
  test('should close only the topmost with Escape or its backdrop', async ({ mount, page }) => {
    const component = await mount(<NestedModalHarness />);
    await component.getByRole('button', { name: 'Edit' }).click();
    const discard = component.getByRole('button', { name: 'Discard', exact: true });
    const inner = component.getByRole('dialog', { name: 'Discard changes?' });
    for (const close of [() => page.keyboard.press('Escape'), () => page.mouse.click(BACKDROP.x, BACKDROP.y)]) {
      await discard.click();
      await expect(inner).toBeVisible();
      await close();
      await expect(inner).toHaveCount(0);
      await expect(component.getByRole('dialog', { name: 'Edit profile' })).toBeVisible();
      await expect(discard).toBeFocused();
      expect(await rootOverflow(page)).toBe('hidden');
    }
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    expect(await rootOverflow(page)).toBe('visible');
    await expect(component.getByTestId('log')).toHaveText(
      'open:outer-trigger open:inner-trigger close:inner-escape open:inner-trigger close:inner-backdrop close:outer-escape'
    );
  });

  test('should show the inner modal above when both open at once', async ({ mount, page }) => {
    const component = await mount(
      <div>
        <Modal defaultOpen title="Outer">
          <Modal defaultOpen title="Inner">
            Content
          </Modal>
        </Modal>
      </div>
    );
    await expect(component.getByRole('heading', { name: 'Inner' })).toBeFocused();
    await component.getByRole('dialog', { name: 'Inner' }).getByRole('button', { name: 'Close' }).click();
    await expect(component.locator('dialog')).toHaveCount(1);
    await expect(component.getByRole('dialog', { name: 'Outer' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
  });

  test('should return to the first trigger when both close at once', async ({ mount, page }) => {
    const component = await mount(<NestedModalHarness />);
    const edit = component.getByRole('button', { name: 'Edit' });
    await edit.click();
    await component.getByRole('button', { name: 'Discard', exact: true }).click();
    await component.getByRole('button', { name: 'Discard both' }).click();
    await expect(component.locator('dialog')).toHaveCount(0);
    expect(await rootOverflow(page)).toBe('visible');
    await expect(edit).toBeFocused();
  });

  test('should keep the page locked until the last of two modals closes', async ({ mount, page }) => {
    const component = await mount(<OverlappingModalsHarness />);
    await component.getByRole('button', { name: 'Open both' }).click();
    await component.getByRole('button', { name: 'Close the first' }).click();
    await expect(component.locator('dialog')).toHaveCount(1);
    expect(await rootOverflow(page)).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    expect(await rootOverflow(page)).toBe('visible');
  });
});

test.describe('Modal scrolling', () => {
  test('should lock the page at its position, then restore its own styles', async ({ mount, page }) => {
    const component = await mount(<UncontrolledModalHarness />);
    await page.evaluate(() => {
      document.documentElement.style.overflow = 'scroll';
      document.documentElement.style.paddingRight = '7px';
      window.scrollTo(0, 5);
    });
    await component.getByRole('button', { name: 'Terms' }).click();
    await page.mouse.move(BACKDROP.x, BACKDROP.y);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(5);
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    expect(
      await page.evaluate(() => {
        const { overflow, paddingRight } = document.documentElement.style;
        return { overflow, paddingRight };
      })
    ).toEqual({ overflow: 'scroll', paddingRight: '7px' });
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(5);
  });

  test('should keep the position of a page that scrolls in its body', async ({ mount, page }) => {
    await page.addStyleTag({ content: 'html, body { height: 100%; } body { margin: 0; overflow: auto; }' });
    const component = await mount(<UncontrolledModalHarness />);
    const trigger = component.getByRole('button', { name: 'Terms' });
    await page.mouse.move(BACKDROP.x, BACKDROP.y);
    await page.mouse.wheel(0, 10);
    const top = () => trigger.evaluate((element) => element.getBoundingClientRect().top);
    await expect.poll(top).toBeLessThan(0);
    const before = await top();
    await trigger.evaluate((element: HTMLElement) => element.click());
    await expect(component.getByRole('dialog')).toBeVisible();
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(200);
    expect(await top()).toBe(before);
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).toBe('auto');
  });

  test('should show long content from its start, and scroll it with the keyboard, at 320px', async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    const component = await mount(<LongModalHarness />);
    const dialog = component.getByRole('dialog');
    await expect(dialog.getByRole('heading')).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    await page.keyboard.press('End');
    await expect(dialog.getByRole('button', { name: 'Accept' })).toBeInViewport({ ratio: 1 });
    const box = (await panel(dialog).boundingBox())!;
    expect(box.x).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThan(320);
  });
});

test.describe('Modal motion', () => {
  test('should stay modal while it fades out, then return the focus', async ({ mount }) => {
    const component = await mount(<UncontrolledModalHarness defaultOpen />);
    const dialog = component.locator('dialog');
    await dialog.evaluate((element) => {
      element.style.animationDuration = '1500ms';
    });
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveAttribute('data-state', 'closing');
    expect(await isModal(dialog)).toBe(true);
    await expect(dialog).toHaveCount(0);
  });

  test('should stay open when it is opened again while it fades out', async ({ mount, page }) => {
    const component = await mount(<ControlledModalHarness />);
    const edit = component.getByRole('button', { name: 'Edit' });
    await edit.click();
    const dialog = component.locator('dialog');
    await dialog.evaluate((element) => {
      element.style.animationDuration = '500ms';
    });
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveAttribute('data-state', 'closing');
    // The page is still inert, so only a program can ask for it.
    await edit.evaluate((element: HTMLElement) => element.click());
    await expect(dialog).toHaveAttribute('data-state', 'open');
    await page.waitForTimeout(700);
    expect(await isModal(dialog)).toBe(true);
    expect(await rootOverflow(page)).toBe('hidden');
  });

  test('should not wait for an endless animation of its content', async ({ mount, page }) => {
    const component = await mount(<BusyModalHarness />);
    await component.getByRole('button', { name: 'Load' }).click();
    await expect(component.getByRole('dialog').locator('svg').last()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
  });

  test('should open and close without any animation with reduced motion', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(<UncontrolledModalHarness />);
    await component.getByRole('button', { name: 'Terms' }).click();
    const dialog = component.getByRole('dialog');
    const countAnimations = (element: Element) => element.getAnimations({ subtree: true }).length;
    expect(await dialog.evaluate(countAnimations)).toBe(0);
    const whileClosing = await dialog.evaluate((element) => {
      element.dataset.state = 'closing';
      return element.getAnimations({ subtree: true }).length;
    });
    expect(whileClosing).toBe(0);
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
  });
});

test.describe('Modal appearance', () => {
  for (const size of ['sm', 'md', 'lg', 'xl'] as const) {
    test(`should be as wide as size ${size} allows, in the middle of the viewport`, async ({ mount, page }) => {
      await page.setViewportSize({ width: 1400, height: 800 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const component = await mount(<UncontrolledModalHarness defaultOpen size={size} />);
      const box = panel(component.getByRole('dialog'));
      await expectStyle(box, { width: token(`component-modal-content-max-width-${size}`) });
      const { x, y, width, height } = (await box.boundingBox())!;
      expect(x + width / 2).toBeCloseTo(700, 0);
      expect(y + height / 2).toBeCloseTo(400, 0);
    });
  }

  test('should draw its panel and backdrop from the modal tokens', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(<UncontrolledModalHarness defaultOpen />);
    const dialog = component.getByRole('dialog');
    await expectStyle(dialog, {
      'background-color': token('component-modal-backdrop-background'),
      'backdrop-filter': token('component-modal-backdrop-blur'),
    });
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
    await expectStyle(panel(dialog), {
      'background-color': token('component-modal-content-background'),
      'border-radius': token('component-modal-content-border-radius'),
      'box-shadow': token('component-modal-content-shadow'),
    });
  });

  test('should limit the radius of a round theme to its padding', async ({ mount }) => {
    const component = await mount(
      <div style={{ '--lufa-component-modal-content-border-radius': '9999px' } as React.CSSProperties}>
        <Modal defaultOpen title="Round">
          Content
        </Modal>
      </div>
    );
    await expectStyle(panel(component.getByRole('dialog')), {
      'border-radius': token('component-modal-content-padding'),
    });
  });

  test('should follow the theme and mode of the subtree that holds it', async ({ mount }) => {
    const component = await mount(
      <div>
        <div data-theme="" data-mode="high-contrast" data-testid="subtree">
          <Modal defaultOpen title="High contrast">
            Content
          </Modal>
        </div>
      </div>
    );
    const read = (locator: Locator) =>
      locator.evaluate((element) =>
        getComputedStyle(element).getPropertyValue('--lufa-core-color-neutral-surface-default')
      );
    const inside = await read(component.getByRole('dialog'));
    expect(inside).toBe(await read(component.getByTestId('subtree')));
    const outside = await component
      .page()
      .evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--lufa-core-color-neutral-surface-default')
      );
    expect(inside).not.toBe(outside);
    await expectStyle(panel(component.getByRole('dialog')), {
      'background-color': token('component-modal-content-background'),
    });
  });

  test('should not inherit the text styles of the place that holds it', async ({ mount }) => {
    const component = await mount(
      <div
        style={{
          color: 'rgb(1, 2, 3)',
          cursor: 'pointer',
          fontSize: '40px',
          fontWeight: 900,
          lineHeight: 3,
          textAlign: 'center',
          textTransform: 'uppercase',
          letterSpacing: '9px',
          whiteSpace: 'nowrap',
        }}
      >
        <Modal defaultOpen title="Plain">
          <span data-testid="content">Content</span>
        </Modal>
      </div>
    );
    await expectStyle(component.getByTestId('content'), {
      color: token('semantic-ui-text-primary'),
      cursor: 'auto',
      'font-size': token('semantic-typography-body-default'),
      'font-weight': token('semantic-typography-font-weight-normal'),
      'line-height': token('semantic-typography-body-line-height'),
      'text-align': 'start',
      'text-transform': 'none',
      'letter-spacing': 'normal',
      'white-space': 'normal',
    });
  });

  test('should place its close button at the inline end in both directions', async ({ mount, page }) => {
    for (const direction of ['ltr', 'rtl'] as const) {
      const component = await mount(
        <div dir={direction}>
          <Modal defaultOpen title="Direction">
            Content
          </Modal>
        </div>
      );
      const title = (await component.getByRole('heading').boundingBox())!;
      const close = (await component.getByRole('button', { name: 'Close' }).boundingBox())!;
      if (direction === 'ltr') expect(close.x).toBeGreaterThan(title.x);
      else expect(close.x).toBeLessThan(title.x);
      await component.unmount();
      expect(await rootOverflow(page)).toBe('visible');
    }
  });

  test('should keep the edge of its panel and the ring of its title in forced colors', async ({
    mount,
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const component = await mount(<UncontrolledModalHarness />);
    await component.getByRole('button', { name: 'Terms' }).focus();
    await page.keyboard.press('Enter');
    const dialog = component.getByRole('dialog');
    const box = panel(dialog);
    await expect(box).toHaveCSS('border-top-style', 'solid');
    expect(await paintedContrast(box, 'border-top-color', 'own')).toBeGreaterThanOrEqual(UI_CONTRAST);
    await expect(dialog.getByRole('heading')).toBeFocused();
    await expect(dialog.getByRole('heading')).toHaveCSS('outline', /solid 2px$/);
  });
});

test.describe('Modal contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <Modal
        defaultOpen
        role="alertdialog"
        title="Delete the invoice?"
        description="This cannot be undone."
        footer={<Button variant="danger">Delete</Button>}
      >
        The invoice was sent on Monday.
      </Modal>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show the close icon and the focus rings in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(<UncontrolledModalHarness />);
      await component.getByRole('button', { name: 'Terms' }).focus();
      await page.keyboard.press('Enter');
      const dialog = component.getByRole('dialog');
      const close = dialog.getByRole('button', { name: 'Close' });
      expect(await paintedContrast(close, 'color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
      const heading = dialog.getByRole('heading');
      await expect(heading).toHaveCSS('outline-style', 'solid');
      expect(await paintedContrast(heading, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
      // Not with Tab, which skips the buttons in Safari on macOS. The last key keeps the ring visible.
      await close.focus();
      expect(await paintedContrast(close, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.setViewportSize({ width: 1230, height: 960 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(<ModalVariantsHarness />);
    await expect.poll(() => page.frames().length).toBe(5);
    for (const frame of page.frames().slice(1)) {
      await expect(frame.getByRole('heading')).toBeVisible();
      // Only one of the documents can show its focus.
      await frame.evaluate(() => (document.activeElement as HTMLElement).blur());
    }
    await expect(component).toHaveScreenshot('modal-all-variants.png');
  });
});
