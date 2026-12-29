import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/experimental-ct-react';

import {
  OrderedThemeNameStorageHarness,
  OrderedThemeOptionsHarness,
  OrderedThemeStorageHarness,
  SharedThemeHarness,
  ThemeHarness,
  ThemeHydrationHarness,
} from './useTheme.harness';

/** Renders the tree hydrated by ThemeHydrationHarness in a real Node process, without any DOM. */
const SERVER_RENDER = `
  import { createElement as h } from 'react';
  import { renderToString } from 'react-dom/server';
  import { useTheme } from '@grasdouble/lufa_design-system';
  const ThemeOutput = () => {
    const { theme, mode, effectiveMode } = useTheme({ defaultTheme: 'ocean', defaultMode: 'light' });
    return h('output', { 'data-testid': 'hydrated' }, theme + ' ' + mode + ' ' + effectiveMode);
  };
  process.stdout.write(renderToString(h(ThemeOutput)));
`;

test.describe('useTheme', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.clear();
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.removeAttribute('data-mode');
    });
  });

  for (const failure of ['access', 'read', 'write'] as const) {
    test(`should keep shared themes usable when storage fails on ${failure}`, async ({ mount, page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.evaluate((failure) => {
        if (failure === 'access') {
          Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() {
              throw new DOMException('Storage blocked', 'SecurityError');
            },
          });
        } else {
          Storage.prototype[failure === 'read' ? 'getItem' : 'setItem'] = () => {
            throw new DOMException('Storage unavailable', 'QuotaExceededError');
          };
        }
      }, failure);

      const component = await mount(
        <div>
          <ThemeHarness />
          <SharedThemeHarness />
        </div>
      );
      await component.getByRole('button', { name: 'Ocean' }).click();
      await expect(component.getByTestId('theme')).toHaveText('ocean');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
      await component.getByRole('button', { name: 'Legacy dark' }).click();
      await expect(component.getByTestId('theme-mode')).toHaveText('dark');
      await expect(component.getByTestId('legacy-mode')).toHaveText('dark');
      await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
      await component.getByRole('button', { name: 'Legacy contrast' }).click();
      await expect(component.getByTestId('theme-mode')).toHaveText('high-contrast');
      expect(errors).toEqual([]);
    });
  }

  test('should synchronize theme and explicit mode with the document and storage', async ({ mount, page }) => {
    const component = await mount(<ThemeHarness />);

    await component.getByRole('button', { name: 'Ocean' }).click();
    await component.getByRole('button', { name: 'Dark' }).click();

    await expect(component.getByTestId('theme')).toHaveText('ocean');
    await expect(component.getByTestId('mode')).toHaveText('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('lufa-theme-name'))).toBe('ocean');
    expect(await page.evaluate(() => localStorage.getItem('lufa-theme-mode'))).toBe('dark');
  });

  test('should resolve auto mode while retaining token selector attributes', async ({ mount, page }) => {
    const component = await mount(<ThemeHarness />);
    await component.getByRole('button', { name: 'Dark' }).click();
    await component.getByRole('button', { name: 'Auto' }).click();

    await expect(component.getByTestId('mode')).toHaveText('auto');
    await expect(page.locator('html')).toHaveAttribute('data-theme', '');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
  });

  test('should hydrate valid legacy storage values', async ({ mount, page }) => {
    await page.evaluate(() => {
      localStorage.setItem('lufa-theme-name', 'forest');
      localStorage.setItem('lufa-theme-mode', 'dark');
    });
    const component = await mount(<ThemeHarness />);
    await expect(component.getByTestId('theme')).toHaveText('forest');
    await expect(component.getByTestId('mode')).toHaveText('dark');
  });

  test('should preserve persisted auto mode over a resolved DOM mode', async ({ mount, page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => {
      localStorage.setItem('lufa-theme-mode', 'auto');
      document.documentElement.setAttribute('data-mode', 'light');
    });

    const component = await mount(<ThemeHarness />);

    await expect(component.getByTestId('mode')).toHaveText('auto');
    await expect(component.getByTestId('effective-mode')).toHaveText('dark');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });

  test('should follow live system preferences in auto mode, contrast first', async ({ mount, page }) => {
    const component = await mount(<ThemeHarness />);
    const effective = component.getByTestId('effective-mode');
    const html = page.locator('html');
    await expect(component.getByTestId('mode')).toHaveText('auto');
    await expect(effective).toHaveText('light');

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(effective).toHaveText('dark');
    await expect(html).toHaveAttribute('data-mode', 'dark');

    await page.emulateMedia({ colorScheme: 'dark', contrast: 'more' });
    await expect(effective).toHaveText('high-contrast');
    await expect(html).toHaveAttribute('data-mode', 'high-contrast');

    await page.emulateMedia({ colorScheme: 'dark', contrast: 'no-preference' });
    await expect(effective).toHaveText('dark');
    await expect(html).toHaveAttribute('data-mode', 'dark');
    await expect(component.getByTestId('mode')).toHaveText('auto');
  });

  test('should keep an explicit mode when the system asks for more contrast', async ({ mount, page }) => {
    const component = await mount(
      <div>
        <ThemeHarness />
        <SharedThemeHarness />
      </div>
    );
    await component.getByRole('button', { name: 'Dark', exact: true }).click();
    await page.emulateMedia({ contrast: 'more' });
    // Without an explicit mode the document would now be in high contrast.
    await expect.poll(() => page.evaluate(() => matchMedia('(prefers-contrast: more)').matches)).toBe(true);
    await expect(component.getByTestId('effective-mode')).toHaveText('dark');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });

  test('should treat a preset data-mode as an explicit mode, as documented', async ({ mount, page }) => {
    await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
    const component = await mount(<ThemeHarness />);
    await expect(component.getByTestId('mode')).toHaveText('light');
    await page.emulateMedia({ contrast: 'more' });
    await expect(component.getByTestId('effective-mode')).toHaveText('light');
  });

  test('should neither read nor write storage when it is disabled', async ({ mount, page }) => {
    await page.evaluate(() => {
      localStorage.setItem('lufa-theme-name', 'forest');
      localStorage.setItem('lufa-theme-mode', 'high-contrast');
    });
    const component = await mount(<ThemeHarness options={{ enableStorage: false }} />);
    await expect(component.getByTestId('theme')).toHaveText('default');
    await expect(component.getByTestId('mode')).toHaveText('auto');

    await component.getByRole('button', { name: 'Ocean' }).click();
    await component.getByRole('button', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
    expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({
      'lufa-theme-name': 'forest',
      'lufa-theme-mode': 'high-contrast',
    });
  });

  test('should fall back to the defaults when the stored values are invalid', async ({ mount, page }) => {
    await page.evaluate(() => {
      localStorage.setItem('lufa-theme-name', 'removed-theme');
      localStorage.setItem('lufa-theme-mode', 'sepia');
    });
    const component = await mount(<ThemeHarness options={{ defaultTheme: 'nordic', defaultMode: 'dark' }} />);
    await expect(component.getByTestId('theme')).toHaveText('nordic');
    await expect(component.getByTestId('mode')).toHaveText('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'nordic');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });

  test('should render the defaults on the server, then the stored theme without a hydration error', async ({
    mount,
    page,
  }) => {
    const serverHtml = execFileSync(process.execPath, ['--input-type=module', '--eval', SERVER_RENDER], {
      encoding: 'utf8',
    });
    expect(serverHtml).toBe('<output data-testid="hydrated">ocean light light</output>');

    await page.evaluate(() => {
      localStorage.setItem('lufa-theme-name', 'forest');
      localStorage.setItem('lufa-theme-mode', 'dark');
    });
    const component = await mount(<ThemeHydrationHarness serverHtml={serverHtml} />);
    await expect(component.getByTestId('hydrated')).toHaveText('forest dark dark');
    await expect(component.getByTestId('hydration-errors')).toHaveText('none');
  });

  test('should converge additional theme storage keys on the initialized theme', async ({ mount, page }) => {
    await page.evaluate(() => {
      localStorage.setItem('primary-theme-name', 'ocean');
      localStorage.setItem('secondary-theme-name', 'forest');
    });

    const component = await mount(<OrderedThemeNameStorageHarness />);

    await expect(component.getByTestId('primary-theme')).toHaveText('ocean');
    await expect(component.getByTestId('secondary-theme')).toHaveText('ocean');
    expect(await page.evaluate(() => localStorage.getItem('secondary-theme-name'))).toBe('ocean');
  });
});

test.describe('useThemeMode compatibility adapter', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
      localStorage.clear();
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.removeAttribute('data-mode');
    });
  });

  test('should share one mode source of truth with useTheme', async ({ mount, page }) => {
    const component = await mount(<SharedThemeHarness />);
    await component.getByRole('button', { name: 'Legacy dark' }).click();

    await expect(component.getByTestId('theme-mode')).toHaveText('dark');
    await expect(component.getByTestId('legacy-mode')).toHaveText('dark');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });

  test('should retain high-contrast compatibility without competing document writes', async ({ mount, page }) => {
    const component = await mount(<SharedThemeHarness />);
    await component.getByRole('button', { name: 'Legacy contrast' }).click();

    await expect(component.getByTestId('theme-mode')).toHaveText('high-contrast');
    await expect(component.getByTestId('legacy-mode')).toHaveText('high-contrast');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'high-contrast');
  });

  test('should apply explicit compatibility defaults when useTheme initializes first', async ({ mount, page }) => {
    await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'active' });
    const component = await mount(<OrderedThemeOptionsHarness />);

    await expect(component.getByTestId('theme-mode')).toHaveText('dark');
    await expect(component.getByTestId('legacy-mode')).toHaveText('dark');
    await expect(component.getByTestId('legacy-prefers-dark')).toHaveText('false');
    await expect(component.getByTestId('legacy-prefers-contrast')).toHaveText('false');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });

  test('should hydrate a custom compatibility storage key when useTheme initializes first', async ({ mount, page }) => {
    await page.evaluate(() => localStorage.setItem('custom-mode', 'dark'));
    const component = await mount(<OrderedThemeStorageHarness />);

    await expect(component.getByTestId('theme-mode')).toHaveText('dark');
    await expect(component.getByTestId('legacy-mode')).toHaveText('dark');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });

  test('should not let stale compatibility storage override the initialized shared mode', async ({ mount, page }) => {
    await page.evaluate(() => {
      localStorage.setItem('lufa-theme-mode', 'dark');
      localStorage.setItem('custom-mode', 'light');
    });
    const component = await mount(<OrderedThemeStorageHarness />);

    await expect(component.getByTestId('theme-mode')).toHaveText('dark');
    await expect(component.getByTestId('legacy-mode')).toHaveText('dark');
    expect(await page.evaluate(() => localStorage.getItem('custom-mode'))).toBe('dark');
  });
});
