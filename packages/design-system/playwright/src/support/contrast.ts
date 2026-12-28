import type { MountResult } from '@playwright/experimental-ct-react';
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/experimental-ct-react';

import { getContrastRatio } from '../../../cli/src/utils/wcag';

type Locator = ReturnType<MountResult['locator']>;
type Page = ReturnType<MountResult['page']>;

/** Modes of the default theme. */
export const THEME_MODES = ['light', 'dark', 'high-contrast'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** WCAG 1.4.11 minimum for focus rings, control borders and other UI parts. */
export const UI_CONTRAST = 3;

/** Text minimum: AA, or AAA in high-contrast mode (ADR-003). */
export const textContrast = (mode: ThemeMode): number => (mode === 'high-contrast' ? 7 : 4.5);

/** Switches the default theme to a mode, with reduced motion so that state changes apply at once. */
export async function setThemeMode(page: Page, mode: ThemeMode): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate((value) => {
    document.documentElement.setAttribute('data-theme', '');
    document.documentElement.setAttribute('data-mode', value);
  }, mode);
}

/**
 * Runs axe on the mounted component in every mode of the default theme.
 * High-contrast also enables the AAA contrast rule. A colour pair that axe cannot
 * resolve fails too, so an unreadable text never passes silently.
 */
export async function expectAccessibleInEveryMode(page: Page): Promise<void> {
  for (const mode of THEME_MODES) {
    await setThemeMode(page, mode);
    const { violations, incomplete } = await new AxeBuilder({ page })
      .options({
        rules: {
          'color-contrast-enhanced': { enabled: mode === 'high-contrast' },
          'page-has-heading-one': { enabled: false },
          'landmark-one-main': { enabled: false },
          region: { enabled: false },
        },
      })
      .analyze();
    const problems = [...violations, ...incomplete.filter(({ id }) => id.startsWith('color-contrast'))].flatMap(
      ({ id, nodes }) => nodes.map(({ html, any }) => `${id}: ${html} ${any.map(({ message }) => message).join(' ')}`)
    );
    expect.soft(problems, `axe in ${mode} mode`).toEqual([]);
  }
}

type PaintedProperty =
  'color' | 'background-color' | 'border-top-color' | 'border-bottom-color' | 'outline-color' | 'box-shadow';

/**
 * Contrast of a computed colour against what is painted behind the element (`own`)
 * or around it (`surrounding`), for the parts axe does not judge. Running transitions
 * are completed first, because a colour read halfway belongs to neither state.
 */
export async function paintedContrast(
  locator: Locator,
  property: PaintedProperty,
  backdrop: 'own' | 'surrounding'
): Promise<number> {
  const { foreground, background } = await locator.evaluate(
    (element, options) => {
      for (const transition of element.getAnimations()) transition.finish();
      const value = getComputedStyle(element).getPropertyValue(options.property);
      let node = options.backdrop === 'own' ? element : element.parentElement;
      // Forced colors change a transparent background to another color, still with no opacity.
      while (node && /^rgba\(.*, 0\)$/.test(getComputedStyle(node).backgroundColor)) node = node.parentElement;
      return {
        foreground: /rgba?\([^)]*\)/.exec(value)?.[0] ?? value,
        background: node ? getComputedStyle(node).backgroundColor : 'rgb(255, 255, 255)',
      };
    },
    { property, backdrop }
  );
  const ratio = getContrastRatio(foreground, background);
  if (ratio === null) throw new Error(`Cannot compare ${property} "${foreground}" with "${background}"`);
  return ratio;
}
