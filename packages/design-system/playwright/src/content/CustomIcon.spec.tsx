/**
 * Icons that the consumer brings - Playwright Component Tests
 *
 * A custom icon is compared with a named one in the same place: same box, same colour, same exposure.
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { expectAccessibleInEveryMode } from '../support/contrast';
import { failOnReactErrors } from '../support/overlay';
import { ConsumersHarness, IconHarness, IconSizesHarness, MenuHarness, PaintedIconHarness } from './CustomIcon.harness';

type Locator = ReturnType<MountResult['locator']>;

const KINDS = ['plain', 'own size', 'small size', 'inline size', 'own name', 'component', 'lazy'] as const;
/** The ones whose own size, or late arrival, could move what is around them. */
const COMPARED = ['own size', 'inline size', 'lazy'] as const;

/** The place of an element, relative to an ancestor. */
const boxIn = async (ancestor: Locator, element: Locator) => {
  const [outer, inner] = [(await ancestor.boundingBox())!, (await element.boundingBox())!];
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    x: round(inner.x - outer.x),
    y: round(inner.y - outer.y),
    width: round(inner.width),
    height: round(inner.height),
  };
};

test.describe('Custom icon', () => {
  failOnReactErrors();

  for (const kind of KINDS) {
    test(`should give the size of Icon to an SVG: ${kind}`, async ({ mount }) => {
      const component = await mount(<IconSizesHarness kind={kind} />);
      await expect(component.locator('[data-part=drawing]').last()).toBeVisible();

      for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
        const { width, height } = (await component.getByTestId(`named ${size}`).boundingBox())!;
        const icon = component.getByTestId(`custom ${size}`);

        expect(await icon.boundingBox()).toMatchObject({ width, height });
        expect(await boxIn(icon, icon.locator('svg'))).toEqual({ x: 0, y: 0, width, height });
        // The drawing keeps its proportions, in the middle
        expect(await boxIn(icon, icon.locator('[data-part=drawing]'))).toEqual({
          x: 0,
          y: height / 4,
          width,
          height: height / 2,
        });
      }
    });
  }

  test('should give its colour to currentColor, and leave the other colours alone', async ({ mount }) => {
    const component = await mount(<IconHarness kind="plain" color="error" />);
    const color = await component.getByTestId('icon').evaluate((element) => getComputedStyle(element).color);
    await expect(component.locator('[data-part=drawing]')).toHaveCSS('fill', color);
    await component.unmount();

    const painted = await mount(<PaintedIconHarness />);
    await expect(painted.locator('[data-part=inherited]')).toHaveCSS('fill', 'rgb(1, 2, 3)');
    await expect(painted.locator('[data-part=inherited]')).toHaveCSS('stroke', 'rgb(4, 5, 6)');
    await expect(painted.locator('[data-part=inherited]')).toHaveCSS('stroke-width', '3px');
    await expect(painted.locator('[data-part=own]')).toHaveCSS('fill', 'rgb(7, 8, 9)');
  });

  test('should be hidden from assistive technology, whatever the SVG says about itself', async ({ mount }) => {
    for (const kind of KINDS) {
      const component = await mount(<IconHarness kind={kind} />);
      await expect(component.locator('svg')).toBeVisible();
      expect(await component.ariaSnapshot(), kind).toBe('- main');
      await component.unmount();
    }
  });

  test('should be named exactly once by its title', async ({ mount, page }) => {
    for (const kind of ['named', ...KINDS] as const) {
      const component = await mount(<IconHarness kind={kind} title="Launch" />);
      await expect(component.locator('svg')).toBeVisible();
      expect(await component.ariaSnapshot(), kind).toBe('- main:\n  - img "Launch"');
      await expect(page.getByRole('img')).toHaveCount(1);
      await component.unmount();
    }
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(<IconHarness kind="own name" title="Launch" />);
    await expectAccessibleInEveryMode(page);
  });

  test('should use the colours of the system in forced colors', async ({ mount, page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors: the emulation only changes the media query.');
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(<ConsumersHarness kinds={['named', 'plain']} />);
    const named = component.getByTestId('named md').locator('svg').first();
    const color = await named.evaluate((svg) => getComputedStyle(svg).color);
    await expect(component.getByTestId('plain md').locator('[data-part=drawing]').first()).toHaveCSS('fill', color);
  });
});

test.describe('Custom icon in a control', () => {
  failOnReactErrors();

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`should take the place of a named icon in ${direction}`, async ({ mount, page }) => {
      const component = await mount(<ConsumersHarness kinds={['named', ...COMPARED]} />);
      await page.evaluate((dir) => (document.documentElement.dir = dir), direction);
      await expect(component.locator('[data-part=drawing]').last()).toBeVisible();

      const measure = async (id: string) => {
        const row = component.getByTestId(id);
        const button = row.getByRole('button', { name: 'Launch' });
        const iconButton = row.getByRole('button', { name: 'Fly' });
        return {
          button: await boxIn(row, button),
          iconButton: await boxIn(row, iconButton),
          left: await boxIn(button, button.locator('svg').first()),
          right: await boxIn(button, button.locator('svg').last()),
          alone: await boxIn(iconButton, iconButton.locator('svg')),
        };
      };
      for (const size of ['sm', 'md', 'lg']) {
        const named = await measure(`named ${size}`);
        expect(named.left.x < named.right.x).toBe(direction === 'ltr');
        for (const kind of COMPARED) expect(await measure(`${kind} ${size}`), `${kind} ${size}`).toEqual(named);
      }
    });
  }

  test('should not change the name of the control', async ({ mount, page }) => {
    const component = await mount(<ConsumersHarness kinds={['own name']} />);
    expect(await component.getByTestId('own name md').ariaSnapshot()).toBe('- button "Launch"\n- button "Fly"');
    await component.unmount();

    await mount(<MenuHarness kinds={['own name']} />);
    expect(await page.getByRole('menuitem').ariaSnapshot()).toBe('- menuitem "Launch own name"');
  });

  test('should give way to the spinner while loading', async ({ mount }) => {
    const component = await mount(<ConsumersHarness kinds={['plain']} loading />);
    const button = component.getByTestId('plain md').getByRole('button', { name: 'Launch' });
    const iconButton = component.getByTestId('plain md').getByRole('button', { name: 'Fly' });
    // The spinner replaces the left icon only, as with a named one
    await expect(button.locator('svg')).toHaveCount(2);
    await expect(button.locator('[data-part=drawing]')).toHaveCount(1);
    await expect(iconButton.locator('svg')).toHaveCount(1);
    await expect(iconButton.locator('[data-part=drawing]')).toHaveCount(0);
  });

  test('should have the size of a named icon in a menu', async ({ mount, page }) => {
    await mount(<MenuHarness kinds={['named', ...COMPARED]} />);
    await expect(page.locator('[data-part=drawing]').last()).toBeVisible();
    const measure = (kind: string) => {
      const item = page.getByRole('menuitem', { name: `Launch ${kind}` });
      return boxIn(item, item.locator('svg'));
    };
    const named = await measure('named');
    for (const kind of COMPARED) expect(await measure(kind), kind).toEqual(named);
  });
});
