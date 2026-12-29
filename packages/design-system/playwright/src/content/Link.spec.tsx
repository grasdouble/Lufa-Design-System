/**
 * Link Component - Playwright Component Tests
 *
 * Covers the variants and colors, the safe rel of external links, router and button rendering,
 * and keyboard use. The element contract (tag, ref, HTML attributes, class name) is covered in
 * ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { LinkProps } from '@grasdouble/lufa_design-system';
import { Link } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import {
  expectAccessibleInEveryMode,
  paintedContrast,
  setThemeMode,
  THEME_MODES,
  UI_CONTRAST,
} from '../support/contrast';
import { casesFor, expectStyle, expectStyles, token } from '../support/styles';
import { RouterLinkHarness } from './Link.harness';

const COLOR_CASES: PropCase<LinkProps>[] = [
  { id: 'default', props: {}, styles: { color: token('semantic-interactive-link-default') } },
  ...casesFor<LinkProps>()(
    'color',
    {
      primary: token('semantic-interactive-link-default'),
      secondary: token('semantic-ui-text-secondary'),
      tertiary: token('semantic-ui-text-tertiary'),
      inverse: token('semantic-ui-background-on-primary'),
    },
    'color'
  ),
];

test.describe('Link Component', () => {
  test('should give a native anchor its destination and open it in the same tab', async ({ mount }) => {
    const component = await mount(<Link href="https://example.com">Example</Link>);
    await expect(component).toHaveAttribute('href', 'https://example.com');
    await expect(component).toHaveAttribute('target', '_self');
  });

  // ============================================
  // TEST SUITE: Variants
  // ============================================

  test.describe('Variants', () => {
    test('should apply every color, and darken the primary one on hover', async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const component = await mount(
        <div>
          {COLOR_CASES.map(({ id, props }) => (
            <Link key={id} href="#details" data-testid={id} {...props}>
              {id}
            </Link>
          ))}
        </div>
      );
      await expectStyles(component, COLOR_CASES);
      await component.getByTestId('default').hover();
      await expectStyle(component.getByTestId('default'), { color: token('semantic-interactive-link-hover') });
    });

    test('should underline links at rest and thicken the line on hover and keyboard focus', async ({ mount, page }) => {
      const component = await mount(
        <p>
          Read <Link href="#details">the details</Link> first.
        </p>
      );
      const link = component.getByRole('link');
      const color = await link.evaluate((element) => getComputedStyle(element).color);
      await expect(link).toHaveCSS('text-decoration-line', 'underline');
      await expect(link).toHaveCSS('text-decoration-color', color);
      await expect(link).toHaveCSS('text-decoration-thickness', '1px');
      await link.hover();
      await expect(link).toHaveCSS('text-decoration-thickness', '2px');
      await page.mouse.move(0, 0);
      await expect(link).toHaveCSS('text-decoration-thickness', '1px');
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expect(link).toHaveCSS('text-decoration-thickness', '2px');
    });

    test('should never underline the plain variant', async ({ mount }) => {
      const component = await mount(
        <Link href="#home" variant="plain">
          Home
        </Link>
      );
      await expect(component).toHaveCSS('text-decoration-line', 'none');
      await component.hover();
      await expect(component).toHaveCSS('text-decoration-line', 'none');
    });
  });

  // ============================================
  // TEST SUITE: Security
  // ============================================

  test.describe('Security', () => {
    test('should auto-apply rel="noopener noreferrer" when target="_blank"', async ({ mount }) => {
      const component = await mount(
        <Link href="https://example.com" target="_blank">
          External link
        </Link>
      );
      const rel = await component.getAttribute('rel');
      expect(rel).toBe('noopener noreferrer');
    });

    test('should not apply rel by default when target="_self"', async ({ mount }) => {
      const component = await mount(
        <Link href="https://example.com" target="_self">
          Internal link
        </Link>
      );
      const rel = await component.getAttribute('rel');
      expect(rel).toBeNull();
    });

    test('should respect explicit rel prop even with target="_blank"', async ({ mount }) => {
      const component = await mount(
        <Link href="https://example.com" target="_blank" rel="noopener">
          External link
        </Link>
      );
      const rel = await component.getAttribute('rel');
      expect(rel).toBe('noopener');
    });

    test('should respect explicit rel prop for internal links', async ({ mount }) => {
      const component = await mount(
        <Link href="https://example.com" rel="author">
          Author link
        </Link>
      );
      const rel = await component.getAttribute('rel');
      expect(rel).toBe('author');
    });
  });

  // ============================================
  // TEST SUITE: Polymorphic
  // ============================================

  test.describe('Polymorphic', () => {
    test('should not spread href/target/rel onto a native non-anchor element', async ({ mount }) => {
      const component = await mount(
        <Link as="span" href="https://example.com" target="_blank" rel="author">
          Span link
        </Link>
      );
      for (const attribute of ['href', 'target', 'rel']) await expect(component).not.toHaveAttribute(attribute);
    });

    test('should open a router link in a new tab when target="_blank" is passed', async ({ mount, page }) => {
      const component = await mount(<RouterLinkHarness target="_blank" />);
      const popupPromise = page.waitForEvent('popup', { timeout: 3000 });
      await component.click();
      const popup = await popupPromise;
      await expect(popup).toHaveURL(/#about$/);
      expect(await popup.evaluate(() => window.opener === null)).toBe(true);
      await expect(component).toHaveAttribute('rel', 'noopener noreferrer');
    });

    test('should forward an explicit rel to a router link', async ({ mount }) => {
      const component = await mount(<RouterLinkHarness target="_blank" rel="nofollow" />);
      await expect(component).toHaveAttribute('target', '_blank');
      await expect(component).toHaveAttribute('rel', 'nofollow');
    });

    test('should not send default target or rel to a router link', async ({ mount }) => {
      const component = await mount(<RouterLinkHarness />);
      await expect(component).not.toHaveAttribute('target');
      await expect(component).not.toHaveAttribute('rel');
    });

    test('should not send the default target to a custom component receiving href', async ({ mount }) => {
      const component = await mount(<RouterLinkHarness href="#from-href" />);
      await expect(component).toHaveAttribute('href', '#from-href');
      await expect(component).not.toHaveAttribute('target');
    });

    test('should default to type="button" when as="button" to prevent form submission', async ({ mount }) => {
      const component = await mount(<Link as="button">Button link</Link>);
      const type = await component.getAttribute('type');
      expect(type).toBe('button');
    });

    test('should respect explicit type when as="button"', async ({ mount }) => {
      const component = await mount(
        <Link as="button" type="submit">
          Submit
        </Link>
      );
      const type = await component.getAttribute('type');
      expect(type).toBe('submit');
    });

    test('should remove native button chrome while inheriting inline typography', async ({ mount }) => {
      const component = await mount(
        <p style={{ fontSize: '18px', fontWeight: 700, lineHeight: '28px' }}>
          <Link as="button" variant="plain">
            Copy address
          </Link>
        </p>
      );
      const button = component.getByRole('button', { name: 'Copy address' });
      await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(button).toHaveCSS('border-top-width', '0px');
      await expect(button).toHaveCSS('border-bottom-width', '0px');
      await expect(button).toHaveCSS('padding-left', '0px');
      await expect(button).toHaveCSS('padding-right', '0px');
      await expect(button).toHaveCSS('padding-top', '0px');
      await expect(button).toHaveCSS('padding-bottom', '0px');
      await expect(button).toHaveCSS('font-size', '18px');
      await expect(button).toHaveCSS('font-weight', '700');
      await expect(button).toHaveCSS('line-height', '28px');
    });

    test('should retain the underline variant on a native button', async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const component = await mount(<Link as="button">Copy address</Link>);
      await expect(component).toHaveCSS('border-top-width', '0px');
      await expect(component).toHaveCSS('border-bottom-width', '0px');
      await expect(component).toHaveCSS('text-decoration-line', 'underline');
      await expect(component).toHaveCSS('text-decoration-thickness', '1px');
      const box = await component.boundingBox();
      await component.hover();
      await expect(component).toHaveCSS('text-decoration-thickness', '2px');
      expect(await component.boundingBox()).toEqual(box);
    });

    test('should keep disabled buttons inactive and suppress hover feedback', async ({ mount, page }) => {
      let clicks = 0;
      const component = await mount(
        <Link
          as="button"
          disabled
          onClick={() => {
            clicks += 1;
          }}
        >
          Copy address
        </Link>
      );
      await expect(component).toBeDisabled();
      await expect(component).toHaveCSS('cursor', 'not-allowed');
      await expect(component).toHaveCSS('opacity', '0.38');
      const color = await component.evaluate((element) => getComputedStyle(element).color);
      await component.hover();
      await expect(component).toHaveCSS('color', color);
      await expect(component).toHaveCSS('text-decoration-thickness', '1px');
      await page.keyboard.press('Tab');
      await expect(component).not.toBeFocused();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Space');
      expect(clicks).toBe(0);
    });
  });

  // ============================================
  // TEST SUITE: Accessibility
  // ============================================

  test.describe('Accessibility', () => {
    test('should pass axe in every mode of the default theme with every color', async ({ mount, page }) => {
      await mount(
        <div>
          {(['primary', 'secondary', 'tertiary'] as const).map((color) => (
            <p key={color}>
              Read{' '}
              <Link href="#details" color={color}>
                {color} link
              </Link>{' '}
              first.
            </p>
          ))}
          <p style={{ backgroundColor: 'var(--lufa-semantic-interactive-action-primary-default)' }}>
            <Link href="#details" color="inverse">
              inverse link
            </Link>
          </p>
        </div>
      );
      await expectAccessibleInEveryMode(page);
    });

    THEME_MODES.forEach((mode) => {
      test(`should show the focus ring on the page and on a primary fill in ${mode} mode`, async ({ mount, page }) => {
        await setThemeMode(page, mode);
        const component = await mount(
          <div>
            <p>
              <Link href="#page">On the page</Link>
            </p>
            <p style={{ backgroundColor: 'var(--lufa-semantic-interactive-action-primary-default)' }}>
              <Link href="#fill" color="inverse">
                On a primary fill
              </Link>
            </p>
          </div>
        );
        for (const name of ['On the page', 'On a primary fill']) {
          const link = component.getByRole('link', { name });
          await page.keyboard.press('Tab');
          await expect(link).toBeFocused();
          const ring = await paintedContrast(link, 'outline-color', 'surrounding');
          expect.soft(ring, name).toBeGreaterThanOrEqual(UI_CONTRAST);
        }
      });
    });

    test('should activate as a button with Enter and Space without submitting its form', async ({ mount, page }) => {
      let clicks = 0;
      let submissions = 0;
      const component = await mount(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submissions += 1;
          }}
        >
          <Link
            as="button"
            onClick={() => {
              clicks += 1;
            }}
          >
            Copy address
          </Link>
        </form>
      );
      const button = component.getByRole('button', { name: 'Copy address' });
      await page.keyboard.press('Tab');
      await expect(button).toBeFocused();
      await expect(button).toHaveCSS('outline-style', 'solid');
      await expect(button).toHaveCSS('outline-width', '2px');
      await page.keyboard.press('Enter');
      await expect.poll(() => clicks).toBe(1);
      await page.keyboard.press('Space');
      await expect.poll(() => clicks).toBe(2);
      expect(submissions).toBe(0);
    });

    test('should disable transitions when reduced motion is requested', async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const component = await mount(<Link as="button">Copy address</Link>);
      await expect(component).toHaveCSS('transition-duration', '0s');
    });
  });

  test.describe('Visual Regression', () => {
    test('should match all variants and colors', async ({ mount }) => {
      const component = await mount(
        <main
          style={{
            width: '720px',
            padding: '32px',
            color: 'var(--lufa-semantic-ui-text-primary)',
            backgroundColor: 'var(--lufa-semantic-ui-background-page)',
          }}
        >
          <h1 style={{ margin: '0 0 24px', fontSize: '28px' }}>Link variants</h1>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '20px' }}>Underline</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
              {(['primary', 'secondary', 'tertiary'] as const).map((color) => (
                <Link key={color} href={`#${color}`} color={color}>
                  {color}
                </Link>
              ))}
            </div>
          </section>

          <section
            style={{
              marginBottom: '24px',
              padding: '16px',
              backgroundColor: 'var(--lufa-semantic-interactive-action-primary-default)',
            }}
          >
            <Link href="#inverse" color="inverse">
              inverse
            </Link>
          </section>

          <section style={{ marginBottom: '24px' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '20px' }}>Plain and external</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
              <Link href="#plain" variant="plain">
                Plain link
              </Link>
              <Link href="https://example.com" target="_blank">
                External link
              </Link>
            </div>
          </section>

          <section>
            <h2 style={{ margin: '0 0 12px', fontSize: '20px' }}>Inline actions (native buttons)</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
              <Link as="button">Copy address</Link>
              <Link as="button" variant="plain">
                Plain action
              </Link>
              <Link as="button" disabled>
                Unavailable action
              </Link>
            </div>
          </section>
        </main>
      );

      await component.page().evaluate(() => document.fonts.ready);
      await expect(component).toHaveScreenshot('link-all-variants.png');
    });
  });
});
