import type { ReactElement } from 'react';
import { expect, test } from '@playwright/experimental-ct-react';

import { DotNav } from '@grasdouble/lufa_design-system';

import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyle, token } from '../support/styles';

const sections = [
  { id: 'intro', label: 'Introduction' },
  { id: 'details', label: 'Details' },
];

test.describe('DotNav', () => {
  test('should expose a named list of buttons and mark the active one', async ({ mount }) => {
    const component = await mount(
      <div>
        <DotNav sections={sections} activeId="intro" onSelect={() => undefined} />
        <DotNav sections={sections} activeId="details" onSelect={() => undefined} aria-label="Article sections" />
      </div>
    );
    await expect(component).toMatchAriaSnapshot(`
      - navigation "Page sections":
        - button "Introduction"
        - button "Details"
      - navigation "Article sections":
        - button "Introduction"
        - button "Details"
    `);
    const page = component.getByRole('navigation', { name: 'Page sections' });
    await expect(page.getByRole('button', { name: 'Introduction' })).toHaveAttribute('aria-current', 'location');
    await expect(page.getByRole('button', { name: 'Details' })).not.toHaveAttribute('aria-current');
  });

  test('should still take its name from ariaLabel, unless it has an aria-label', async ({ mount, page }) => {
    const names = async (nav: ReactElement) => {
      const component = await mount(nav);
      const name = await page.getByRole('navigation').getAttribute('aria-label');
      await component.unmount();
      return name;
    };
    const props = { sections, activeId: 'intro', onSelect: () => undefined };

    expect(await names(<DotNav {...props} />)).toBe('Page sections');
    expect(await names(<DotNav {...props} ariaLabel="Old" />)).toBe('Old');
    expect(await names(<DotNav {...props} ariaLabel="Old" aria-label="New" />)).toBe('New');
    expect(await names(<DotNav {...props} aria-label="New" ariaLabel="Old" />)).toBe('New');
    // An optional prop of a wrapper, not given
    expect(await names(<DotNav {...props} ariaLabel="Old" aria-label={undefined} />)).toBe('Old');
    expect(await names(<DotNav {...props} aria-label={undefined} />)).toBe('Page sections');
  });

  test('should select a section with the pointer, Enter and Space', async ({ mount, page }) => {
    const selected: string[] = [];
    const component = await mount(
      <DotNav sections={sections} activeId="intro" onSelect={(id: string) => selected.push(id)} />
    );
    await component.getByRole('button', { name: 'Details' }).click();
    await expect.poll(() => selected).toEqual(['details']);

    await component.getByRole('button', { name: 'Introduction' }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => selected).toEqual(['details', 'intro']);

    await page.keyboard.press('Tab');
    await expect(component.getByRole('button', { name: 'Details' })).toBeFocused();
    await page.keyboard.press('Space');
    await expect.poll(() => selected).toEqual(['details', 'intro', 'details']);
  });

  test('should show the label of the active, hovered and focused dots only', async ({ mount, page }) => {
    const component = await mount(<DotNav sections={sections} activeId="intro" onSelect={() => undefined} />);
    const label = component.getByText('Details');
    await expect(component.getByText('Introduction')).toHaveCSS('opacity', '1');
    await expect(label).toHaveCSS('opacity', '0');

    await component.getByRole('button', { name: 'Details' }).hover();
    await expect(label).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await expect(label).toHaveCSS('opacity', '0');

    await page.keyboard.press('Tab');
    await expect(label).toHaveCSS('opacity', '0');
    await page.keyboard.press('Tab');
    await expect(component.getByRole('button', { name: 'Details' })).toBeFocused();
    await expect(label).toHaveCSS('opacity', '1');
  });

  test('should size its dots with the spacing token', async ({ mount }) => {
    const component = await mount(<DotNav sections={sections} activeId="intro" onSelect={() => undefined} />);
    await expectStyle(component.getByRole('button', { name: 'Details' }), {
      width: token('semantic-ui-spacing-compact'),
      height: token('semantic-ui-spacing-compact'),
      'border-radius': token('semantic-ui-border-radius-full'),
    });
  });

  for (const position of ['left', 'right'] as const) {
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`should stay on the ${position} edge with its labels inwards in ${dir}`, async ({ mount, page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const component = await mount(
          <div dir={dir}>
            <DotNav sections={sections} activeId="intro" position={position} onSelect={() => undefined} />
          </div>
        );
        const nav = component.getByRole('navigation');
        await expectStyle(nav, { position: 'fixed', [position]: token('semantic-ui-spacing-comfortable') });

        const viewport = page.viewportSize()!.width;
        const dot = (await nav.getByRole('button', { name: 'Introduction' }).boundingBox())!;
        const label = (await nav.getByText('Introduction').boundingBox())!;
        if (position === 'left') {
          expect(dot.x + dot.width).toBeLessThan(viewport / 2);
          expect(label.x).toBeGreaterThan(dot.x + dot.width);
        } else {
          expect(dot.x).toBeGreaterThan(viewport / 2);
          expect(label.x + label.width).toBeLessThan(dot.x);
        }
      });
    }
  }

  test('should keep every dot visible and the active one distinct in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const component = await mount(
      <DotNav
        sections={sections}
        activeId="intro"
        onSelect={() => undefined}
        style={{ backgroundColor: 'Canvas', color: 'CanvasText' }}
      />
    );
    const readDot = (name: string) =>
      component.getByRole('button', { name }).evaluate((element) => {
        const { backgroundColor, borderTopColor, borderTopStyle, borderTopWidth } = getComputedStyle(element);
        return { backgroundColor, borderTopColor, borderTopStyle, borderTopWidth };
      });
    const canvas = await component.evaluate((element) => getComputedStyle(element).backgroundColor);
    const active = await readDot('Introduction');
    const inactive = await readDot('Details');

    expect(inactive).toMatchObject({ borderTopStyle: 'solid', borderTopWidth: '1px' });
    expect(inactive.borderTopColor).not.toBe(canvas);
    expect(active.backgroundColor).not.toBe(canvas);
    expect(active.backgroundColor).not.toBe(inactive.backgroundColor);
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(<DotNav sections={sections} activeId="intro" onSelect={() => undefined} />);
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show resting dots and set apart active and hovered ones in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(<DotNav sections={sections} activeId="intro" onSelect={() => undefined} />);
      const active = component.getByRole('button', { name: 'Introduction' });
      const resting = component.getByRole('button', { name: 'Details' });
      const read = async (dot: typeof active) => ({
        color: await dot.evaluate((element) => getComputedStyle(element).backgroundColor),
        width: (await dot.boundingBox())?.width ?? 0,
        contrast: await paintedContrast(dot, 'background-color', 'surrounding'),
      });
      const rest = await read(resting);
      const emphasized = [await read(active)];
      await resting.hover();
      emphasized.push(await read(resting));

      expect(rest.contrast).toBeGreaterThanOrEqual(UI_CONTRAST);
      for (const dot of emphasized) {
        expect(dot.contrast).toBeGreaterThanOrEqual(UI_CONTRAST);
        expect(dot.color).not.toBe(rest.color);
        expect(dot.width).toBeGreaterThan(rest.width * 1.5);
      }

      await page.keyboard.press('Tab');
      await expect(active).toBeFocused();
      expect(await paintedContrast(active, 'outline-color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
    });
  });
});
