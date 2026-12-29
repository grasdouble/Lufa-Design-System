import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Button, IconButton, Tooltip } from '@grasdouble/lufa_design-system';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
} from '../support/contrast';
import { failOnReactErrors, isOpen, measure, press, renderOnServer, tabKey } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import {
  FixedTooltipHarness,
  ModalTriggerHarness,
  OwnedTriggerHarness,
  SharedTriggerHarness,
  TooltipHarness,
  TooltipHydrationHarness,
  TooltipInModalHarness,
  TooltipVariantsHarness,
} from './Tooltip.harness';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

const TEXT = 'Visible to everyone';
/** The tooltip element, also while it is closed. Not by role: a tooltip that is a name has none. */
const tip = (component: Locator) => component.locator('[popover="manual"]');
/** A point far from the trigger. */
const leave = (page: Page) => page.mouse.move(5, 5);

failOnReactErrors();

test.describe('Tooltip name and description', () => {
  test('should describe its trigger, also while it is closed', async ({ mount }) => {
    const component = await mount(<TooltipHarness />);
    const trigger = component.getByRole('button', { name: 'Publish' });
    await expect(trigger).toHaveAccessibleDescription(TEXT);
    await expect(tip(component)).toBeHidden();
    await expect(tip(component)).toHaveAttribute('role', 'tooltip');
  });

  test('should name its trigger with purpose="label", and expose its text once', async ({ mount, page }) => {
    const component = await mount(
      <div style={{ padding: '80px' }}>
        <Tooltip trigger={<Button iconLeft="search" />} purpose="label">
          Search
        </Tooltip>
      </div>
    );
    const trigger = component.getByRole('button', { name: 'Search' });
    await expect(trigger).toHaveAccessibleDescription('');
    await trigger.hover();
    await expect(tip(component)).toBeVisible();
    await expect(component).toMatchAriaSnapshot(`- button "Search"`);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  });

  test('should show the label of an IconButton that asks for it', async ({ mount }) => {
    const component = await mount(
      <div style={{ padding: '80px' }}>
        <IconButton key="with" icon="trash" label="Delete invoice 42" tooltip />
        <IconButton key="without" icon="star" label="Without" />
      </div>
    );
    await expect(tip(component)).toHaveCount(1);
    const trigger = component.getByRole('button', { name: 'Delete invoice 42' });
    await expect(trigger).toHaveAccessibleDescription('');
    await trigger.hover();
    await expect(tip(component)).toBeVisible();
    await expect(tip(component)).toHaveText('Delete invoice 42');
  });

  test('should keep the description, the handlers and the ref of its trigger', async ({ mount }) => {
    const component = await mount(<OwnedTriggerHarness />);
    const trigger = component.getByRole('button', { name: 'Publish' });
    await expect(trigger).toHaveAccessibleDescription(`Saved a minute ago. ${TEXT}`);
    await trigger.hover();
    await expect(tip(component)).toBeVisible();
    await trigger.focus();
    await trigger.click();
    await expect(component.getByTestId('log')).toHaveText('enter focus click');
    await component.getByRole('button', { name: 'Render' }).click();
    await component.getByRole('button', { name: 'Render' }).click();
    // Called once, although the trigger was rendered several times.
    await expect(component.getByTestId('ref')).toHaveText('BUTTON');
  });

  test('should be in the server markup of a paragraph, and hydrate without an error', async ({ mount }) => {
    const serverHtml = renderOnServer(
      `h('p', null, 'Status: ', h(ds.Tooltip, { trigger: h(ds.Button, null, 'Draft') }, 'Visible to you only'))`
    );
    expect(serverHtml).toMatch(/<span[^>]* role="tooltip"[^>]*>Visible to you only<\/span><\/p>$/);
    const component = await mount(<TooltipHydrationHarness serverHtml={serverHtml} />);
    await expect(component.getByRole('button')).toHaveAccessibleDescription('Visible to you only');
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
  });
});

test.describe('Tooltip opening', () => {
  for (const strict of [false, true]) {
    test(`should show on hover after a delay, and hide when the pointer leaves${strict ? ' in StrictMode' : ''}`, async ({
      mount,
      page,
    }) => {
      const component = await mount(<TooltipHarness strict={strict} />);
      await component.getByRole('button', { name: 'Publish' }).hover();
      // On the clock of the animation, because the browser can be slower than the delay.
      const visibility = await tip(component).evaluate((element) => {
        const [animation] = element.getAnimations();
        const delay = Number(animation.effect!.getTiming().delay);
        const at = (time: number) => {
          animation.currentTime = time;
          return getComputedStyle(element).visibility;
        };
        return { delay, before: at(delay - 1), after: at(delay + 1) };
      });
      expect(visibility).toEqual({ delay: 200, before: 'hidden', after: 'visible' });
      await expect(tip(component)).toBeVisible();
      await leave(page);
      await expect(tip(component)).toBeHidden();
      await expect(component.getByTestId('log')).toHaveText('open:hover close:hover');
    });
  }

  test('should show at once on keyboard focus, and hide when the focus leaves', async ({
    mount,
    page,
    browserName,
  }) => {
    const component = await mount(<TooltipHarness />);
    await component.getByRole('button', { name: 'Before' }).focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(component.getByRole('button', { name: 'Publish' })).toBeFocused();
    await expect(tip(component)).toBeVisible();
    expect(await tip(component).evaluate((element) => element.getAnimations()[0]?.effect?.getTiming().delay ?? 0)).toBe(
      0
    );
    await page.keyboard.press(tabKey(browserName));
    await expect(component.getByRole('button', { name: 'After' })).toBeFocused();
    await expect(tip(component)).toBeHidden();
    await expect(component.getByTestId('log')).toHaveText('open:focus close:focus');
  });

  test('should not show because of a click', async ({ mount, page }) => {
    const component = await mount(<TooltipHarness />);
    await component.getByRole('button', { name: 'Publish' }).click();
    await page.waitForTimeout(400);
    await expect(tip(component)).toBeHidden();
    // The pointer opened it before the press, which closed it for as long as the pointer stays.
    await expect(component.getByTestId('log')).toHaveText('open:hover close:dismiss');
  });

  test('should not show for a pointer that only passes over the trigger', async ({ mount, page }) => {
    const component = await mount(<TooltipHarness />);
    // In one task, so that React does not render between them.
    await component.getByRole('button', { name: 'Publish' }).evaluate((trigger) => {
      for (const type of ['pointerover', 'pointerout']) {
        trigger.dispatchEvent(
          new PointerEvent(type, { pointerType: 'mouse', bubbles: true, relatedTarget: document.body })
        );
      }
    });
    await page.waitForTimeout(400);
    await expect(tip(component)).toBeHidden();
    await expect(component.getByTestId('log')).toHaveText('open:hover close:hover');
  });

  test('should not show for a touch', async ({ mount, page }) => {
    const component = await mount(<TooltipHarness />);
    await component.getByRole('button', { name: 'Publish' }).evaluate((trigger) => {
      for (const type of ['pointerover', 'pointerenter', 'pointerdown', 'pointerup']) {
        trigger.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true }));
      }
    });
    await page.waitForTimeout(400);
    await expect(component.getByTestId('log')).toBeEmpty();
  });

  test('should wait for the delay but not fade with reduced motion', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(<TooltipHarness />);
    await component.getByRole('button', { name: 'Publish' }).hover();
    const timing = await tip(component).evaluate((element) => {
      const { delay, duration } = element.getAnimations()[0].effect!.getTiming();
      return { delay, duration };
    });
    expect(timing).toEqual({ delay: 200, duration: 0 });
    await expect(tip(component)).toBeVisible();
  });

  test('should stay as its parent wants', async ({ mount, page }) => {
    const component = await mount(<FixedTooltipHarness open={false} />);
    await component.getByRole('button').hover();
    await expect(component.getByTestId('log')).toHaveText('open:hover');
    await expect(tip(component)).toBeHidden();
    await component.update(<FixedTooltipHarness open />);
    await expect(tip(component)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(component.getByTestId('log')).toHaveText('open:hover close:dismiss');
    await expect(tip(component)).toBeVisible();
  });
});

test.describe('Tooltip on hover and focus (WCAG 1.4.13)', () => {
  test('should stay while the pointer goes over it, across the gap', async ({ mount, page }) => {
    const component = await mount(<TooltipHarness />);
    const trigger = component.getByRole('button', { name: 'Publish' });
    await trigger.hover();
    await expect(tip(component)).toBeVisible();
    const { gap, box } = await measure(trigger, tip(component));
    expect(gap).toBeGreaterThan(4);
    const x = box.x + box.width / 2;
    // Slowly, so that the pointer stops in the gap.
    await page.mouse.move(x, box.y + box.height + gap / 2, { steps: 10 });
    await page.waitForTimeout(300);
    await expect(tip(component)).toBeVisible();
    await page.mouse.move(x, box.y + box.height / 2, { steps: 5 });
    await page.waitForTimeout(300);
    await expect(tip(component)).toBeVisible();
    // Back to the trigger, then away.
    await trigger.hover();
    await page.waitForTimeout(300);
    await expect(component.getByTestId('log')).toHaveText('open:hover');
    await leave(page);
    await expect(tip(component)).toBeHidden();
  });

  test('should stay for the focus when the pointer leaves, and for the pointer when the focus leaves', async ({
    mount,
    page,
  }) => {
    const component = await mount(<TooltipHarness />);
    const trigger = component.getByRole('button', { name: 'Publish' });
    await component.getByRole('button', { name: 'Before' }).press('Shift');
    await trigger.focus();
    await expect(tip(component)).toBeVisible();
    await trigger.hover();
    await leave(page);
    await page.waitForTimeout(200);
    await expect(tip(component)).toBeVisible();
    await trigger.hover();
    await component.getByRole('button', { name: 'After' }).focus();
    await page.waitForTimeout(200);
    await expect(tip(component)).toBeVisible();
    await leave(page);
    await expect(tip(component)).toBeHidden();
  });

  for (const opened of ['hover', 'focus'] as const) {
    test(`should close with Escape after a ${opened}, without moving the pointer or the focus`, async ({
      mount,
      page,
    }) => {
      const component = await mount(<TooltipHarness />);
      const trigger = component.getByRole('button', { name: 'Publish' });
      if (opened === 'hover') await trigger.hover();
      else {
        await component.getByRole('button', { name: 'Before' }).press('Shift');
        await trigger.focus();
      }
      await expect(tip(component)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(tip(component)).toBeHidden();
      await page.waitForTimeout(300);
      await expect(component.getByTestId('log')).toHaveText(`open:${opened} close:dismiss`);
      if (opened === 'focus') await expect(trigger).toBeFocused();
    });
  }

  test('should close with Escape without closing the Modal behind it', async ({ mount, page }) => {
    const component = await mount(<TooltipInModalHarness />);
    await component.getByRole('button', { name: 'Open' }).click();
    const dialog = component.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Publish' }).hover();
    await expect(tip(component)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip(component)).toBeHidden();
    await page.waitForTimeout(300);
    await expect(dialog).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(component.locator('dialog')).toHaveCount(0);
  });
});

test.describe('Tooltip on the trigger of another overlay', () => {
  for (const nested of ['IconButton', 'Tooltip'] as const) {
    test(`should stay closed when a Modal gives the focus back to the same ${nested}`, async ({ mount, page }) => {
      const component = await mount(<ModalTriggerHarness nested={nested} />);
      const trigger = component.getByRole('button', { name: 'Open settings' });
      await press(page, trigger);
      await expect(component.getByRole('heading', { name: 'Settings' })).toBeFocused();
      await expect(tip(component)).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(component.locator('dialog')).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await page.waitForTimeout(300);
      await expect(tip(component)).toBeHidden();
    });
  }

  for (const kind of ['menu', 'popover'] as const) {
    for (const nested of ['IconButton', 'Tooltip'] as const) {
      test(`should work with a ${kind} on the same ${nested}`, async ({ mount, page }) => {
        const component = await mount(<SharedTriggerHarness kind={kind} nested={nested} />);
        const name = nested === 'IconButton' ? 'Invoice actions' : 'Actions';
        const trigger = component.getByRole('button', { name, exact: true });
        const surface = component.locator('[popover="auto"]');
        await expect(trigger).toHaveAttribute('aria-haspopup', kind === 'menu' ? 'menu' : 'dialog');
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        if (nested === 'Tooltip') await expect(trigger).toHaveAccessibleDescription('Invoice actions');

        // The pointer shows the tooltip, and a press replaces it with the surface.
        await trigger.hover();
        await expect(tip(component)).toBeVisible();
        await trigger.click();
        await expect(surface).toBeVisible();
        await expect(tip(component)).toBeHidden();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect(component.getByTestId('log')).toHaveText('open:trigger');
        if (kind === 'menu') await expect(surface).toHaveAccessibleName(name);

        // Escape closes the surface, and the focus that comes back does not show the tooltip.
        await leave(page);
        await page.keyboard.press('Escape');
        await expect(surface).toHaveCount(0);
        await expect(trigger).toBeFocused();
        await page.waitForTimeout(300);
        await expect(tip(component)).toBeHidden();
        await expect(component.getByTestId('log')).toHaveText('open:trigger close:dismiss');

        // The keyboard does the same.
        await press(page, trigger);
        await expect(surface).toBeVisible();
        await expect(tip(component)).toBeHidden();
        if (kind === 'menu') {
          await page.keyboard.press('Enter');
          await expect(component.getByTestId('log')).toHaveText(/close:select download:true$/);
        }
      });
    }
  }
});

test.describe('Tooltip appearance', () => {
  test('should use the tooltip tokens', async ({ mount }) => {
    const component = await mount(<TooltipHarness defaultOpen />);
    await expectStyle(tip(component), {
      'background-color': token('component-tooltip-background'),
      color: token('component-tooltip-text'),
      'padding-block': token('component-tooltip-padding-block'),
      'padding-inline': token('component-tooltip-padding-inline'),
      'border-radius': token('component-tooltip-border-radius'),
      'font-size': token('component-tooltip-font-size'),
      'box-shadow': token('component-tooltip-shadow'),
    });
  });

  test('should keep an edge in forced colors', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(<TooltipHarness defaultOpen />);
    await expect(tip(component)).toHaveCSS('border-top-style', 'solid');
    expect(await paintedContrast(tip(component), 'border-top-color', 'own')).toBeGreaterThanOrEqual(3);
  });

  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(<TooltipHarness defaultOpen />);
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show readable text in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(<TooltipHarness defaultOpen />);
      expect(await paintedContrast(tip(component), 'color', 'own')).toBeGreaterThanOrEqual(textContrast(mode));
    });
  });

  test('should be open in the top layer', async ({ mount }) => {
    const component = await mount(<TooltipHarness defaultOpen />);
    expect(await isOpen(tip(component))).toBe(true);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(<TooltipVariantsHarness />);
    await expect(component).toHaveScreenshot('tooltip-all-variants.png');
  });
});
