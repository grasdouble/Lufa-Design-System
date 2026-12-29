import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

import { Switch } from '@grasdouble/lufa_design-system';

import { centerOffset, DISABLED_LABEL, DRAWN, drawn, SIZES } from '../support/choice';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  textContrast,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { expectStyle, token } from '../support/styles';

/** Position and size of the thumb inside the border of its track. */
const readThumb = (track: ReturnType<MountResult['locator']>) =>
  track.evaluate((element) => {
    const { left, right, top, bottom, width, height } = getComputedStyle(element, '::before');
    const [l, r, t, b, w, h] = [left, right, top, bottom, width, height].map(parseFloat);
    return { left: l, right: r, top: t, bottom: b, width: w, height: h };
  });

test.describe('Switch', () => {
  test('should be a native checkbox with the switch role', async ({ mount }) => {
    const component = await mount(<Switch label="Dark mode" description="For this device." errorMessage="Failed." />);
    const control = component.getByRole('switch', { name: 'Dark mode', exact: true });
    await expect(control).toHaveAttribute('type', 'checkbox');
    await expect(control).not.toHaveAttribute('aria-checked');
    await expect(control).toHaveAccessibleDescription('For this device. Failed.');
    await expect(control).toHaveAttribute('aria-invalid', 'true');
  });

  test('should toggle from its label, its track and the Space key', async ({ mount, page }) => {
    const component = await mount(<Switch label="Dark mode" />);
    const control = component.getByRole('switch');
    await component.getByText('Dark mode').click();
    await expect(control).toBeChecked();
    await control.click();
    await expect(control).not.toBeChecked();
    await page.keyboard.press('Space');
    await expect(control).toBeChecked();
  });

  test('should draw the track of every state', async ({ mount }) => {
    const component = await mount(
      <div>
        <Switch label="Off" />
        <Switch label="On" defaultChecked />
        <Switch label="Error" error />
        <Switch label="Disabled" disabled defaultChecked error />
        <fieldset disabled>
          <Switch label="Inherited" />
        </fieldset>
      </div>
    );
    const track = (name: string) => drawn(component.getByRole('switch', { name, exact: true }));
    // The thumb is painted with the text color of the track.
    await expectStyle(track('Off'), { ...DRAWN.off, color: token('semantic-interactive-border-default') });
    await expectStyle(track('On'), DRAWN.on);
    await expectStyle(track('Error'), DRAWN.offInvalid);
    const disabled = { ...DRAWN.disabled, color: token('semantic-interactive-border-default') };
    await expectStyle(track('Disabled'), disabled);
    await expectStyle(track('Inherited'), disabled);
    await expectStyle(component.getByText('Inherited'), DISABLED_LABEL);
  });

  for (const direction of ['ltr', 'rtl'] as const) {
    for (const size of SIZES) {
      test(`should move its round thumb to the inline end when on, in ${direction} and size ${size}`, async ({
        mount,
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const component = await mount(
          <div dir={direction}>
            <Switch label="Off" size={size} />
            <Switch label="On" size={size} defaultChecked />
            <Switch label="Error off" size={size} error />
            <Switch label="Error on" size={size} defaultChecked error />
          </div>
        );
        const [start, end] = direction === 'ltr' ? (['left', 'right'] as const) : (['right', 'left'] as const);
        for (const name of ['Off', 'On', 'Error off', 'Error on']) {
          await test.step(name, async () => {
            const thumb = await readThumb(drawn(component.getByRole('switch', { name, exact: true })));
            const [near, far] = name.toLowerCase().endsWith('on') ? [end, start] : [start, end];
            expect.soft(thumb.width).toBeCloseTo(thumb.height, 1);
            for (const gap of [thumb.top, thumb.bottom, thumb[near]]) expect.soft(gap).toBeCloseTo(2, 1);
            expect.soft(thumb[far]).toBeGreaterThan(thumb.width);
          });
        }
      });
    }
  }

  test('should animate its thumb unless reduced motion is requested', async ({ mount, page }) => {
    const component = await mount(<Switch label="Dark mode" />);
    const duration = () =>
      drawn(component.getByRole('switch')).evaluate((track) =>
        parseFloat(getComputedStyle(track, '::before').transitionDuration)
      );
    expect(await duration()).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await duration()).toBe(0);
  });

  for (const size of SIZES) {
    test(`should have a 24px target that covers its track in size ${size}`, async ({ mount }) => {
      const component = await mount(<Switch aria-label="Dark mode" size={size} />);
      const control = component.getByRole('switch');
      const target = (await control.boundingBox())!;
      const track = (await drawn(control).boundingBox())!;
      expect(target.height).toBeGreaterThanOrEqual(Math.max(24, track.height));
      expect(target.width).toBeGreaterThanOrEqual(track.width);
      expect(track.width).toBe(2 * track.height);
      expect(await centerOffset(control)).toBeLessThan(1);
    });
  }

  test('should keep its track and thumb apart in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const component = await mount(
      <div>
        <Switch label="Off" />
        <Switch label="On" defaultChecked />
        <Switch label="Disabled" disabled />
        <Switch label="Disabled on" disabled defaultChecked />
      </div>
    );
    for (const control of await component.getByRole('switch').all()) {
      const [track, thumb] = await drawn(control).evaluate((element) => [
        getComputedStyle(element).backgroundColor,
        getComputedStyle(element, '::before').backgroundColor,
      ]);
      expect(thumb).not.toBe(track);
    }
  });
});

test.describe('Switch contrast in the default theme', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        <Switch label="Dark mode" description="For this device." />
        <Switch label="Alerts" errorMessage="Turn it on." required defaultChecked />
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  THEME_MODES.forEach((mode) => {
    test(`should show its track, thumb, focus and disabled label in ${mode} mode`, async ({ mount, page }) => {
      await setThemeMode(page, mode);
      const component = await mount(
        <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)' }}>
          <Switch label="Off" />
          <Switch label="On" defaultChecked />
          <Switch label="Disabled" disabled />
          <Switch label="Locked" disabled defaultChecked />
        </div>
      );
      const thumbContrast = (name: string) =>
        paintedContrast(drawn(component.getByRole('switch', { name })), 'color', 'own');
      const quiet = await thumbContrast('Off');
      for (const name of ['Disabled', 'Locked']) {
        const contrast = await thumbContrast(name);
        expect.soft(contrast, `${name} thumb, no stronger than an enabled off one`).toBeLessThanOrEqual(quiet);
        expect.soft(contrast, `${name} thumb`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      for (const name of ['Off', 'On']) {
        const track = drawn(component.getByRole('switch', { name }));
        const border = await paintedContrast(track, 'border-top-color', 'surrounding');
        expect.soft(border, `${name} border`).toBeGreaterThanOrEqual(UI_CONTRAST);
        // The thumb is painted with the text color of the track.
        expect.soft(await thumbContrast(name), `${name} thumb`).toBeGreaterThanOrEqual(UI_CONTRAST);
        await page.keyboard.press('Tab');
        await expect(track).toHaveCSS('outline-style', 'solid');
        const ring = await paintedContrast(track, 'outline-color', 'surrounding');
        expect.soft(ring, `${name} focus ring`).toBeGreaterThanOrEqual(UI_CONTRAST);
      }
      const disabled = await paintedContrast(component.getByText('Disabled'), 'color', 'surrounding');
      expect.soft(disabled, 'disabled label').toBeGreaterThanOrEqual(textContrast(mode));
    });
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(
      <div
        style={{
          display: 'grid',
          gap: '16px',
          padding: '32px',
          width: '600px',
          backgroundColor: 'var(--lufa-semantic-ui-background-page)',
        }}
      >
        {SIZES.map((size) => (
          <div key={size} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <Switch size={size} label={`Off ${size}`} />
            <Switch size={size} label={`On ${size}`} defaultChecked />
          </div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <Switch disabled label="Disabled off" />
          <Switch disabled label="Disabled on" defaultChecked />
        </div>
        <Switch label="With a description" description="Supporting text" />
        <Switch label="Invalid" errorMessage="Turn it on to continue." required />
        <Switch label="Invalid and on" error defaultChecked />
        <Switch label={'A long label that wraps on several lines. '.repeat(4)} />
        <Switch aria-label="Without a visible label" defaultChecked />
        <Switch dir="rtl" label="Right to left" defaultChecked />
      </div>
    );
    await expect(component).toHaveScreenshot('switch-all-variants.png');
  });
});
