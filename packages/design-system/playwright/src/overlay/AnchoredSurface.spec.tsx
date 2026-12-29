/**
 * Where Tooltip, Popover and DropdownMenu put their surface: next to the trigger, in the viewport,
 * and above everything. The older browsers are reproduced by hiding the recent APIs, so the three
 * generations must pass the same tests.
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import type { OldBrowser } from '../support/overlay';
import type { Kind, Place } from './AnchoredSurface.harness';
import { countPageListeners, failOnReactErrors, isInViewport, measure, pretend } from '../support/overlay';
import { expectStyle, token } from '../support/styles';
import { InsideHarness, PageScrollHarness, PlacedHarness, ScrollingHarness } from './AnchoredSurface.harness';

type Locator = ReturnType<MountResult['locator']>;

const KINDS: Kind[] = ['Tooltip', 'Popover', 'DropdownMenu'];
const OFFSET: Record<Kind, number> = { Tooltip: 8, Popover: 16, DropdownMenu: 4 };
const GENERATIONS: (OldBrowser | 'current')[] = ['current', 'without anchor positioning', 'without popover'];

const surface = (component: Locator) => component.locator('[data-placement]');
const trigger = (component: Locator) => component.getByRole('button', { name: 'Trigger', includeHidden: true });

failOnReactErrors();

for (const generation of GENERATIONS) {
  test.describe(`Anchored surface, ${generation}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      if (generation !== 'current') await pretend(page, generation);
    });

    for (const kind of KINDS) {
      test(`${kind} should be next to its trigger, on the side and alignment it asks for`, async ({ mount }) => {
        const placements = kind === 'DropdownMenu' ? (['bottom'] as const) : (['top', 'bottom'] as const);
        const aligns = {
          Tooltip: ['center'],
          Popover: ['start', 'center', 'end'],
          DropdownMenu: ['start', 'end'],
        } as const;
        for (const dir of ['ltr', 'rtl'] as const) {
          for (const placement of placements) {
            for (const align of aligns[kind]) {
              await test.step(`${placement} ${align} ${dir}`, async () => {
                const component = await mount(
                  <PlacedHarness
                    kind={kind}
                    placement={kind === 'DropdownMenu' ? undefined : placement}
                    align={align}
                    dir={dir}
                    style={{ top: '300px', left: '500px' }}
                    defaultOpen
                  />
                );
                await expect(surface(component)).toBeVisible();
                const place = await measure(trigger(component), surface(component));
                expect(place.side).toBe(placement);
                expect(place.gap).toBeCloseTo(OFFSET[kind], 0);
                const edge = align === 'center' ? 'center' : (align === 'start') === (dir === 'ltr') ? 'left' : 'right';
                expect(place[edge]).toBeCloseTo(0, 0);
                await component.unmount();
              });
            }
          }
        }
      });

      const corners = {
        'top left': { top: '4px', left: '4px' },
        'top right': { top: '4px', right: '4px' },
        'bottom left': { bottom: '4px', left: '4px' },
        'bottom right': { bottom: '4px', right: '4px' },
      };
      test(`${kind} should stay in the viewport, clear of its trigger, in every corner`, async ({ mount, page }) => {
        for (const [corner, style] of Object.entries(corners)) {
          for (const align of ['start', 'end'] as const) {
            await test.step(`${corner} ${align}`, async () => {
              const component = await mount(<PlacedHarness kind={kind} align={align} style={style} defaultOpen />);
              await expect(surface(component)).toBeVisible();
              expect(await isInViewport(page, surface(component))).toBe(true);
              const { side } = await measure(trigger(component), surface(component));
              expect(side).toBe(corner.startsWith('top') ? 'bottom' : 'top');
              await component.unmount();
            });
          }
        }
      });

      for (const [name, size] of [
        ['at 320px', { width: 320, height: 480 }],
        // A viewport of 1280 by 720 pixels at 200% zoom.
        ['at 200% zoom', { width: 640, height: 360 }],
      ] as const) {
        test(`${kind} should fit long content in the viewport ${name}`, async ({ mount, page }) => {
          await page.setViewportSize(size);
          for (const { pageHeight, ...style } of [
            { top: '10px', left: '10px', pageHeight: '100vh' },
            { top: '200px', right: '10px', pageHeight: '100vh' },
            { top: '200px', right: '10px', pageHeight: '400vh' },
          ]) {
            const component = await mount(
              <PlacedHarness kind={kind} long={kind !== 'Tooltip'} style={style} pageHeight={pageHeight} defaultOpen />
            );
            await expect(surface(component)).toBeVisible();
            expect(await isInViewport(page, surface(component))).toBe(true);
            if (kind !== 'Tooltip') {
              const reach = await surface(component).evaluate((element) => {
                element.scrollTop = element.scrollHeight;
                return [
                  element.scrollTop + element.clientHeight - element.scrollHeight,
                  element.scrollWidth - element.clientWidth,
                ];
              });
              expect(Math.abs(reach[0])).toBeLessThanOrEqual(1);
              expect(reach[1]).toBe(0);
            }
            await component.unmount();
          }
        });
      }

      test(`${kind} should follow its trigger when a container scrolls, until it closes`, async ({
        mount,
        page,
        browserName,
      }) => {
        const listeners = await countPageListeners(page);
        const component = await mount(<ScrollingHarness kind={kind} />);
        await expect(surface(component)).toBeVisible();
        const before = await measure(trigger(component), surface(component));
        // With anchor positioning, the browser does it alone. Firefox 153 misplaces the surface, so the script does it.
        expect(await listeners()).toBe(generation === 'current' && browserName !== 'firefox' ? 0 : 2);
        await component.getByTestId('scroller').evaluate((element) => {
          element.scrollTop = 60;
        });
        await expect
          .poll(async () => {
            const { gap, side, left } = await measure(trigger(component), surface(component));
            return [side, Math.round(gap), Math.round(left)];
          })
          .toEqual([before.side, Math.round(before.gap), Math.round(before.left)]);
        await component.getByRole('button', { name: 'Hide' }).evaluate((element: HTMLElement) => element.click());
        await expect(surface(component)).toBeHidden();
        expect(await listeners()).toBe(0);
      });

      for (const position of ['static', 'fixed', 'sticky', 'nested'] as const) {
        test(`${kind} should stay next to a ${position} trigger when the page scrolls`, async ({ mount, page }) => {
          const component = await mount(<PageScrollHarness kind={kind} position={position} defaultOpen />);
          // The last one: a nested surface comes after the popover that holds it.
          const target = surface(component).last();
          await expect(target).toBeVisible();
          const read = async () => {
            const { gap, side, left } = await measure(trigger(component), target);
            return [side, Math.round(gap), Math.round(left)];
          };
          const before = await read();
          for (const top of [100, 250, 0]) {
            await page.evaluate((y) => window.scrollTo(0, y), top);
            await expect.poll(read, { message: `scrolled to ${top}`, timeout: 2000 }).toEqual(before);
          }
        });
      }

      // Without the popover API there is no top layer, so a transformed container can still move or clip.
      const places: Place[] =
        generation === 'without popover'
          ? ['a Modal', 'a themed subtree']
          : ['a Modal', 'a clipped and transformed container', 'a themed subtree'];
      for (const place of places) {
        test(`${kind} should show above everything in ${place}`, async ({ mount }) => {
          const component = await mount(<InsideHarness kind={kind} place={place} defaultOpen />);
          await expect(surface(component)).toBeVisible();
          const { side, gap } = await measure(trigger(component), surface(component));
          expect(side).not.toBe('over');
          expect(gap).toBeCloseTo(OFFSET[kind], 0);
          const isOnTop = await surface(component).evaluate((element) => {
            const { left, top, width, height } = element.getBoundingClientRect();
            return [0.1, 0.5, 0.9].every((part) =>
              element.contains(document.elementFromPoint(left + width * part, top + height / 2))
            );
          });
          expect(isOnTop).toBe(true);
          if (place === 'a themed subtree') {
            const read = (locator: Locator) =>
              locator.evaluate((element) =>
                getComputedStyle(element).getPropertyValue('--lufa-core-color-neutral-surface-default')
              );
            expect(await read(surface(component))).toBe(await read(component.getByTestId('subtree')));
            await expectStyle(surface(component), {
              'background-color': token(`component-${kind === 'Tooltip' ? 'tooltip' : 'popover'}-background`),
            });
          }
        });
      }
    }

    test('Popover and DropdownMenu should close with Escape, a press outside, and a press on their trigger', async ({
      mount,
      page,
    }) => {
      for (const kind of ['Popover', 'DropdownMenu'] as const) {
        const component = await mount(<PlacedHarness kind={kind} style={{ top: '100px', left: '100px' }} />);
        for (const close of [
          () => page.keyboard.press('Escape'),
          () => page.mouse.click(900, 600),
          () => trigger(component).click(),
        ]) {
          await trigger(component).focus();
          await page.keyboard.press('Enter');
          await expect(surface(component)).toBeVisible();
          await close();
          await expect(surface(component)).toHaveCount(0);
          // It does not open again.
          await page.waitForTimeout(150);
          await expect(surface(component)).toHaveCount(0);
        }
        await component.unmount();
      }
    });
  });
}

test.describe('Anchored surface with touch', () => {
  test.use({ hasTouch: true });

  for (const generation of GENERATIONS) {
    // The browser starts to close the surface before it sends the click.
    test(`should close by a tap on its trigger, without opening again, ${generation}`, async ({ mount, page }) => {
      if (generation !== 'current') await pretend(page, generation);
      for (const kind of ['Popover', 'DropdownMenu'] as const) {
        const component = await mount(<PlacedHarness kind={kind} style={{ top: '100px', left: '100px' }} />);
        await trigger(component).tap();
        await expect(surface(component)).toBeVisible();
        await trigger(component).tap();
        await page.waitForTimeout(300);
        await expect(surface(component)).toHaveCount(0);
        await component.unmount();
      }
    });
  }
});

test.describe('Anchored surface text', () => {
  test('should not inherit the text styles of the place that holds it', async ({ mount }) => {
    for (const kind of KINDS) {
      const component = await mount(
        <div
          style={{
            fontWeight: 900,
            letterSpacing: '9px',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            textAlign: 'center',
          }}
        >
          <PlacedHarness kind={kind} style={{ top: '300px', left: '300px' }} defaultOpen />
        </div>
      );
      await expectStyle(surface(component), {
        'font-weight': token('semantic-typography-font-weight-normal'),
        'letter-spacing': 'normal',
        'text-transform': 'none',
        'white-space': 'normal',
        'text-align': 'start',
      });
      await component.unmount();
    }
  });
});
