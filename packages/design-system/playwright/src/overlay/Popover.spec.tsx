import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Button, Popover } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode, paintedContrast, UI_CONTRAST } from '../support/contrast';
import { failOnReactErrors, isOpen, press, renderOnServer, tabKey } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import {
  ClosingPopoverHarness,
  NestedDefaultOpenHarness,
  NestedPopoverHarness,
  PopoverHarness,
  PopoverHydrationHarness,
  PopoverInModalHarness,
  PopoverVariantsHarness,
  TwoPopoversHarness,
} from './Popover.harness';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

/** A point of the page without anything to focus. */
const EMPTY = { x: 300, y: 500 };
/** Leaves time for a second, unwanted report. */
const settle = (page: Page) => page.waitForTimeout(150);

failOnReactErrors();

test.describe('Popover name and structure', () => {
  test('should link its trigger and its named dialog', async ({ mount }) => {
    const component = await mount(<PopoverHarness />);
    const trigger = component.getByRole('button', { name: 'Filters' });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).not.toHaveAttribute('aria-controls');
    await trigger.click();
    const popover = component.getByRole('dialog', { name: 'Filters' });
    await expect(popover).toBeVisible();
    expect(await isOpen(popover)).toBe(true);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger).toHaveAttribute('aria-controls', (await popover.getAttribute('id'))!);
  });

  test('should close from its content, and pass its ref and native props', async ({ mount, page }) => {
    const component = await mount(<ClosingPopoverHarness />);
    const trigger = component.getByRole('button', { name: 'Export' });
    await press(page, trigger);
    const popover = component.getByRole('dialog', { name: 'Export' });
    await expect(popover).toHaveClass(/consumer/);
    await expect(trigger).toHaveAttribute('aria-controls', 'export');
    await press(page, component.getByRole('button', { name: 'Apply' }));
    await expect(popover).toHaveCount(0);
    await expect(component.getByTestId('element')).toHaveText('export');
    await expect(trigger).toBeFocused();
  });

  test('should not be rendered on the server, and open after hydration without an error', async ({ mount }) => {
    const serverHtml = renderOnServer(
      `h(ds.Popover, { defaultOpen: true, 'aria-label': 'Filters', trigger: h(ds.Button, null, 'Filters') }, 'Content')`
    );
    expect(serverHtml).toContain('aria-expanded="false"');
    expect(serverHtml).not.toContain('Content');
    const component = await mount(<PopoverHydrationHarness serverHtml={serverHtml} />);
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
    expect(await isOpen(component.getByRole('dialog'))).toBe(true);
  });
});

test.describe('Popover opening and closing', () => {
  /** The reason reported, how to close, and what has the focus afterwards. */
  const ways: [
    name: string,
    reason: string,
    close: (page: Page, component: Locator) => Promise<void>,
    focus: string,
  ][] = [
    ['a press on the trigger', 'trigger', (_, component) => component.getByText('Filters').click(), 'Filters'],
    [
      'the keyboard on the trigger',
      'trigger',
      (page, component) => press(page, component.getByRole('button', { name: 'Filters' })),
      'Filters',
    ],
    ['Escape', 'dismiss', (page) => page.keyboard.press('Escape'), 'Filters'],
    ['a press on the page', 'dismiss', (page) => page.mouse.click(EMPTY.x, EMPTY.y), ''],
    ['a press on another button', 'dismiss', (_, component) => component.getByText('After').click(), 'After'],
    [
      'the focus going to the page',
      'focus-out',
      (_, component) => component.getByRole('button', { name: 'After' }).focus(),
      'After',
    ],
  ];

  for (const strict of [false, true]) {
    for (const [name, reason, close, focus] of ways) {
      test(`should close by ${name} and report it once${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
        browserName,
      }) => {
        const component = await mount(<PopoverHarness strict={strict} />);
        await press(page, component.getByRole('button', { name: 'Filters' }));
        const popover = component.getByRole('dialog');
        await expect(popover).toBeFocused();
        await settle(page);
        await expect(component.getByTestId('log')).toHaveText('open:trigger');
        await close(page, component);
        await expect(popover).toHaveCount(0);
        await settle(page);
        await expect(popover).toHaveCount(0);
        await expect(component.getByTestId('log')).toHaveText(`open:trigger close:${reason}`);
        // Safari does not focus a clicked button.
        if (focus === 'After' && reason === 'dismiss' && browserName === 'webkit') return;
        if (focus) await expect(component.getByRole('button', { name: focus })).toBeFocused();
      });

      test(`should stay open when its parent refuses ${name}${strict ? ' in StrictMode' : ''}`, async ({
        mount,
        page,
      }) => {
        const component = await mount(
          <PopoverHarness strict={strict} refuse={[reason as 'trigger' | 'dismiss' | 'focus-out']} />
        );
        const trigger = component.getByRole('button', { name: 'Filters' });
        // A parent that refuses the trigger refuses the opening too.
        test.skip(reason === 'trigger', 'The popover never opens.');
        await press(page, trigger);
        const popover = component.getByRole('dialog');
        await expect(popover).toBeVisible();
        await close(page, component);
        await settle(page);
        expect(await isOpen(popover)).toBe(true);
        await expect(component.getByTestId('log')).toHaveText(`open:trigger close:${reason}`);
      });
    }
  }

  test('should give the focus to its trigger after Escape, also when the trigger did not open it', async ({
    mount,
    page,
  }) => {
    const component = await mount(<PopoverHarness defaultOpen />);
    await expect(component.getByRole('dialog')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(component.getByRole('dialog')).toHaveCount(0);
    await expect(component.getByRole('button', { name: 'Filters' })).toBeFocused();
    await expect(component.getByTestId('log')).toHaveText('close:dismiss');
  });

  test('should open and close with every press on its trigger', async ({ mount, page }) => {
    const component = await mount(<PopoverHarness />);
    const trigger = component.getByRole('button', { name: 'Filters' });
    for (const expected of [1, 0, 1, 0]) {
      await trigger.click();
      await settle(page);
      await expect(component.getByRole('dialog')).toHaveCount(expected);
    }
    await expect(component.getByTestId('log')).toHaveText('open:trigger close:trigger open:trigger close:trigger');
  });

  test('should stay open while the pointer and the focus are inside', async ({ mount, page, browserName }) => {
    const component = await mount(<PopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Filters' }));
    await page.keyboard.press(tabKey(browserName));
    await expect(component.getByRole('checkbox', { name: 'Paid' })).toBeFocused();
    await component.getByText('Sent').click();
    await expect(component.getByRole('checkbox', { name: 'Sent' })).toBeChecked();
    await settle(page);
    await expect(component.getByTestId('log')).toHaveText('open:trigger');
  });

  test('should close when Tab goes past its last control', async ({ mount, page, browserName }) => {
    const component = await mount(<PopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Filters' }));
    for (let count = 0; count < 3; count++) await page.keyboard.press(tabKey(browserName));
    await expect(component.getByRole('button', { name: 'After' })).toBeFocused();
    await expect(component.getByRole('dialog')).toHaveCount(0);
    await expect(component.getByTestId('log')).toHaveText('open:trigger close:focus-out');
  });

  test('should close when Shift+Tab goes back past its trigger', async ({ mount, page, browserName }) => {
    const component = await mount(<PopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Filters' }));
    const back = tabKey(browserName).replace('Tab', 'Shift+Tab');
    await page.keyboard.press(back);
    await expect(component.getByRole('button', { name: 'Filters' })).toBeFocused();
    await expect(component.getByRole('dialog')).toBeVisible();
    await page.keyboard.press(back);
    await expect(component.getByRole('button', { name: 'Before' })).toBeFocused();
    await expect(component.getByRole('dialog')).toHaveCount(0);
    await expect(component.getByTestId('log')).toHaveText('open:trigger close:focus-out');
  });

  test('should make room for another popover, and report each change once', async ({ mount, page }) => {
    const component = await mount(<TwoPopoversHarness />);
    await component.getByRole('button', { name: 'First' }).click();
    await component.getByRole('button', { name: 'Second' }).click();
    await expect(component.getByRole('dialog', { name: 'Second details' })).toBeVisible();
    await settle(page);
    await expect(component.getByRole('dialog')).toHaveCount(1);
    // The browser reports the close of the first one in a task of its own, before or after the click.
    const entries = (await component.getByTestId('log').innerText()).split(' ');
    expect(entries[0]).toBe('open:first-trigger');
    expect(entries.slice(1).sort()).toEqual(['close:first-dismiss', 'open:second-trigger']);
  });
});

test.describe('Popover with touch', () => {
  test.use({ hasTouch: true });

  test('should close by a tap outside and by a tap on its trigger, and report each once', async ({ mount, page }) => {
    const component = await mount(<PopoverHarness />);
    const trigger = component.getByRole('button', { name: 'Filters' });
    await trigger.tap();
    await expect(component.getByRole('dialog')).toBeVisible();
    await page.touchscreen.tap(EMPTY.x, EMPTY.y);
    await expect(component.getByRole('dialog')).toHaveCount(0);
    await trigger.tap();
    await trigger.tap();
    await settle(page);
    await expect(component.getByRole('dialog')).toHaveCount(0);
    await expect(component.getByTestId('log')).toHaveText('open:trigger close:dismiss open:trigger close:trigger');
  });
});

test.describe('Nested overlays in a Popover', () => {
  test('should close one at a time with Escape', async ({ mount, page }) => {
    const component = await mount(<NestedPopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Account' }));
    await press(page, component.getByRole('button', { name: 'Plan' }));
    await expect(component.getByRole('menuitem', { name: 'Free' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(component.getByRole('menu')).toHaveCount(0);
    await expect(component.getByRole('button', { name: 'Plan' })).toBeFocused();
    await expect(component.getByRole('dialog', { name: 'Account' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(component.getByRole('dialog')).toHaveCount(0);
    await expect(component.getByRole('button', { name: 'Account' })).toBeFocused();
    await expect(component.getByTestId('log')).toHaveText(
      'open:popover-trigger open:menu-trigger close:menu-dismiss close:popover-dismiss'
    );
  });

  test('should stay open behind a Modal opened from its content', async ({ mount, page }) => {
    const component = await mount(<NestedPopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Account' }));
    const trigger = component.getByRole('button', { name: 'Delete' });
    await press(page, trigger);
    await expect(component.getByRole('dialog', { name: 'Delete the account?' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await settle(page);
    await expect(component.getByTestId('log')).toHaveText('open:popover-trigger');
  });

  test('should all show when they open at once', async ({ mount, page }) => {
    const component = await mount(<NestedDefaultOpenHarness />);
    const inner = component.getByRole('dialog', { name: 'Inner' });
    await expect(inner).toBeFocused();
    await settle(page);
    expect(await isOpen(inner)).toBe(true);
    expect(await isOpen(component.getByRole('dialog', { name: 'Middle' }))).toBe(true);
  });
});

test.describe('Popover in a Modal', () => {
  const ways: [name: string, reason: string, close: (page: Page) => Promise<void>][] = [
    ['Escape', 'escape', (page) => page.keyboard.press('Escape')],
    ['a press on the backdrop', 'backdrop', (page) => page.mouse.click(5, 5)],
  ];
  for (const [name, reason, close] of ways) {
    test(`should close before the Modal, not with it, by ${name}`, async ({ mount, page }) => {
      const component = await mount(<PopoverInModalHarness />);
      await press(page, component.getByRole('button', { name: 'Details' }));
      await expect(component.getByRole('dialog', { name: 'Details' })).toBeVisible();
      await close(page);
      await expect(component.getByRole('dialog', { name: 'Details' })).toHaveCount(0);
      await settle(page);
      await expect(component.getByTestId('log')).toHaveText('open:popover-trigger close:popover-dismiss');
      await close(page);
      await expect(component.locator('dialog')).toHaveCount(0);
      await expect(component.getByTestId('log')).toHaveText(
        `open:popover-trigger close:popover-dismiss close:modal-${reason}`
      );
    });
  }
});

test.describe('Popover appearance', () => {
  test('should use the popover tokens, and ring its surface for the keyboard', async ({ mount, page }) => {
    const component = await mount(<PopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Filters' }));
    await expectStyle(component.getByRole('dialog'), {
      'background-color': token('component-popover-background'),
      color: token('component-popover-text'),
      padding: token('component-popover-padding'),
      border: `${token('semantic-ui-border-width-thin')} solid ${token('component-popover-border')}`,
      'border-radius': token('component-popover-border-radius'),
      'box-shadow': token('component-popover-shadow'),
      outline: `${token('component-shared-focus-outline-width')} solid ${token('component-shared-focus-outline-color')}`,
    });
  });

  test('should limit the radius of a round theme to its padding', async ({ mount }) => {
    const component = await mount(
      <div style={{ '--lufa-component-popover-border-radius': '9999px' } as React.CSSProperties}>
        <Popover defaultOpen aria-label="Round" trigger={<Button>Round</Button>}>
          Content
        </Popover>
      </div>
    );
    await expectStyle(component.getByRole('dialog'), { 'border-radius': token('component-popover-padding') });
  });

  test('should keep its edge and its ring in forced colors', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(<PopoverHarness />);
    await press(page, component.getByRole('button', { name: 'Filters' }));
    const popover = component.getByRole('dialog');
    expect(await paintedContrast(popover, 'border-top-color', 'own')).toBeGreaterThanOrEqual(UI_CONTRAST);
    await expect(popover).toHaveCSS('outline-style', 'solid');
  });

  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(<PopoverHarness defaultOpen />);
    await expectAccessibleInEveryMode(page);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.setViewportSize({ width: 700, height: 420 });
    // One popover closes the others, so the variants are drawn by nesting them.
    const component = await mount(<PopoverVariantsHarness />);
    await expect(component.getByRole('dialog')).toHaveCount(2);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await expect(page).toHaveScreenshot('popover-all-variants.png');
  });
});
