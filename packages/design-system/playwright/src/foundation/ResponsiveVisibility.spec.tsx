/**
 * Responsive Visibility Tests
 *
 * Tests for the responsive visibility pattern (show/hide props) on Box component.
 *
 * Test Coverage:
 * - hideFrom prop at different breakpoints
 * - showFrom prop at different breakpoints
 * - Responsive object syntax (show={{ base: true, md: false }})
 * - Combined props (intersection of every condition)
 * - Preservation of the component's own display type
 * - Viewport resize behavior, including range edges and fractional widths
 */

import { expect, test } from '@playwright/experimental-ct-react';

import { Box, Center, Flex, Grid, Stack } from '@grasdouble/lufa_design-system';

test.describe('Responsive Visibility Pattern', () => {
  // ============================================
  // HIDEFROM PROP TESTS
  // ============================================

  test.describe('hideFrom prop', () => {
    test('hideFrom="md" hides element on medium screens and up', async ({ mount, page }) => {
      await mount(
        <Box hideFrom="md" data-testid="test-box">
          Hidden from md and up
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be visible
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Tablet viewport (>= 768px) - should be hidden
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeHidden();

      // Desktop viewport (>= 1024px) - should be hidden
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });

    test('hideFrom="lg" hides element on large screens and up', async ({ mount, page }) => {
      await mount(
        <Box hideFrom="lg" data-testid="test-box">
          Hidden from lg and up
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be visible
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Tablet viewport (>= 768px, < 1024px) - should be visible
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeVisible();

      // Desktop viewport (>= 1024px) - should be hidden
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });

    test('hideFrom="sm" hides element on small screens and up', async ({ mount, page }) => {
      await mount(
        <Box hideFrom="sm" data-testid="test-box">
          Hidden from sm and up
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Extra small viewport (< 640px) - should be visible
      await page.setViewportSize({ width: 320, height: 568 });
      await expect(testBox).toBeVisible();

      // Small viewport (>= 640px) - should be hidden
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeHidden();
    });
  });

  // ============================================
  // SHOWFROM PROP TESTS
  // ============================================

  test.describe('showFrom prop', () => {
    test('showFrom="md" shows element only on medium screens and up', async ({ mount, page }) => {
      await mount(
        <Box showFrom="md" data-testid="test-box">
          Visible from md and up
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be hidden
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeHidden();

      // Tablet viewport (>= 768px) - should be visible
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeVisible();

      // Desktop viewport (>= 1024px) - should be visible
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeVisible();
    });

    test('showFrom="lg" shows element only on large screens and up', async ({ mount, page }) => {
      await mount(
        <Box showFrom="lg" data-testid="test-box">
          Visible from lg and up
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be hidden
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeHidden();

      // Tablet viewport (>= 768px, < 1024px) - should be hidden
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeHidden();

      // Desktop viewport (>= 1024px) - should be visible
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeVisible();
    });
  });

  // ============================================
  // SHOW/HIDE BOOLEAN PROPS
  // ============================================

  test.describe('show and hide boolean props', () => {
    test('hide={true} hides element', async ({ mount, page }) => {
      await mount(
        <Box hide data-testid="test-box">
          Always hidden
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Should be hidden at all viewport sizes
      await page.setViewportSize({ width: 320, height: 568 });
      await expect(testBox).toBeHidden();

      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });

    test('show={false} hides element', async ({ mount, page }) => {
      await mount(
        <Box show={false} data-testid="test-box">
          Always hidden
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Should be hidden at all viewport sizes
      await page.setViewportSize({ width: 320, height: 568 });
      await expect(testBox).toBeHidden();

      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });

    test('show={true} shows element', async ({ mount, page }) => {
      await mount(
        <Box show data-testid="test-box">
          Always visible
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Should be visible at all viewport sizes
      await page.setViewportSize({ width: 320, height: 568 });
      await expect(testBox).toBeVisible();

      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeVisible();
    });
  });

  // ============================================
  // RESPONSIVE OBJECT SYNTAX
  // ============================================

  test.describe('responsive object syntax', () => {
    test('show={{ base: true, md: false }} - visible on mobile, hidden on desktop', async ({ mount, page }) => {
      await mount(
        <Box show={{ base: true, md: false }} data-testid="test-box">
          Mobile only
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be visible
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Tablet viewport (>= 768px) - should be hidden
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeHidden();

      // Desktop viewport (>= 1024px) - should be hidden
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });

    test('show={{ base: false, md: true }} - hidden on mobile, visible on desktop', async ({ mount, page }) => {
      await mount(
        <Box show={{ base: false, md: true }} data-testid="test-box">
          Desktop only
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be hidden
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeHidden();

      // Tablet viewport (>= 768px) - should be visible
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeVisible();

      // Desktop viewport (>= 1024px) - should be visible
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeVisible();
    });

    test('hide={{ base: false, md: true }} - visible on mobile, hidden on desktop', async ({ mount, page }) => {
      await mount(
        <Box hide={{ base: false, md: true }} data-testid="test-box">
          Mobile only (hide syntax)
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be visible
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Tablet viewport (>= 768px) - should be hidden
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeHidden();
    });

    test('show={{ base: true, md: false, lg: true }} - complex responsive pattern', async ({ mount, page }) => {
      await mount(
        <Box show={{ base: true, md: false, lg: true }} data-testid="test-box">
          Complex visibility
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile viewport (< 768px) - should be visible
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Tablet viewport (>= 768px, < 1024px) - should be hidden
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeHidden();

      // Desktop viewport (>= 1024px) - should be visible
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeVisible();
    });
  });

  // ============================================
  // VIEWPORT RESIZE BEHAVIOR
  // ============================================

  test.describe('viewport resize behavior', () => {
    test('element visibility updates smoothly when viewport is resized', async ({ mount, page }) => {
      await mount(
        <Box hideFrom="md" data-testid="test-box">
          Responsive content
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Start at mobile
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Resize to tablet
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(testBox).toBeHidden();

      // Resize back to mobile
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Resize to desktop
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(testBox).toBeHidden();

      // Resize back to mobile
      await page.setViewportSize({ width: 375, height: 667 });
      await expect(testBox).toBeVisible();
    });
  });

  // ============================================
  // DISPLAY TYPE PRESERVATION
  // ============================================

  test.describe('display type preservation', () => {
    const DisplayFixture = {
      Flex: { display: 'flex', element: <Flex showFrom="md" justify="end" data-testid="target" /> },
      'inline Flex': { display: 'inline-flex', element: <Flex inline showFrom="md" data-testid="target" /> },
      Grid: { display: 'grid', element: <Grid columns={2} showFrom="md" data-testid="target" /> },
      Stack: { display: 'flex', element: <Stack direction="horizontal" showFrom="md" data-testid="target" /> },
      Center: { display: 'flex', element: <Center showFrom="md" data-testid="target" /> },
      'Box as="span"': { display: 'inline', element: <Box as="span" showFrom="md" data-testid="target" /> },
    };

    for (const [name, { display, element }] of Object.entries(DisplayFixture)) {
      test(`showFrom keeps the ${display} display of ${name}`, async ({ mount, page }) => {
        await page.setViewportSize({ width: 767, height: 800 });
        await mount(<div>{element}</div>);
        const target = page.getByTestId('target');
        await expect(target).toHaveCSS('display', 'none');

        await page.setViewportSize({ width: 768, height: 800 });
        await expect(target).toHaveCSS('display', display);
      });
    }

    test('show keeps the display type each time it toggles across base, md, and lg', async ({ mount, page }) => {
      await page.setViewportSize({ width: 640, height: 800 });
      await mount(
        <div>
          <Flex show={{ base: true, md: false, lg: true }} data-testid="show" />
          <Grid hide={{ base: true, md: false, lg: true }} data-testid="hide" />
        </div>
      );
      await expect(page.getByTestId('show')).toHaveCSS('display', 'flex');
      await expect(page.getByTestId('hide')).toHaveCSS('display', 'none');

      await page.setViewportSize({ width: 800, height: 800 });
      await expect(page.getByTestId('show')).toHaveCSS('display', 'none');
      await expect(page.getByTestId('hide')).toHaveCSS('display', 'grid');

      await page.setViewportSize({ width: 1024, height: 800 });
      await expect(page.getByTestId('show')).toHaveCSS('display', 'flex');
      await expect(page.getByTestId('hide')).toHaveCSS('display', 'none');
    });
  });

  // ============================================
  // COMBINED PROPS
  // ============================================

  test.describe('combined props', () => {
    test('showFrom and hideFrom together limit visibility to the range between them', async ({ mount, page }) => {
      await page.setViewportSize({ width: 767, height: 800 });
      await mount(
        <div>
          <Flex showFrom="md" hideFrom="lg" data-testid="range" />
          <Flex showFrom="lg" hideFrom="md" data-testid="empty" />
        </div>
      );
      const range = page.getByTestId('range');
      const empty = page.getByTestId('empty');

      for (const { width, display } of [
        { width: 767, display: 'none' },
        { width: 768, display: 'flex' },
        { width: 1023, display: 'flex' },
        { width: 1024, display: 'none' },
      ]) {
        await page.setViewportSize({ width, height: 800 });
        await expect(range).toHaveCSS('display', display);
        await expect(empty).toHaveCSS('display', 'none');
      }
    });

    test('an element is visible only where both show and hide allow it', async ({ mount, page }) => {
      await page.setViewportSize({ width: 640, height: 800 });
      await mount(
        <Box show={{ base: false, md: true }} hide={{ base: false, lg: true }} data-testid="test-box">
          Content
        </Box>
      );
      const testBox = page.getByTestId('test-box');
      await expect(testBox).toBeHidden();
      await page.setViewportSize({ width: 768, height: 800 });
      await expect(testBox).toBeVisible();
      await page.setViewportSize({ width: 1024, height: 800 });
      await expect(testBox).toBeHidden();
    });

    test('show={false} wins over showFrom', async ({ mount, page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await mount(
        <Box show={false} showFrom="md" data-testid="test-box">
          Content
        </Box>
      );
      await expect(page.getByTestId('test-box')).toBeHidden();
    });
  });

  // ============================================
  // RANGE EDGES
  // ============================================

  test.describe('range edges', () => {
    test('the base range ends at 320px', async ({ mount, page }) => {
      await page.setViewportSize({ width: 319, height: 800 });
      await mount(
        <Box showFrom="xs" data-testid="test-box">
          Content
        </Box>
      );
      await expect(page.getByTestId('test-box')).toBeHidden();
      await page.setViewportSize({ width: 320, height: 800 });
      await expect(page.getByTestId('test-box')).toBeVisible();
    });

    const starts = { xs: 320, sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 } as const;
    for (const [breakpoint, start] of Object.entries(starts)) {
      test(`${breakpoint} starts exactly at ${start}px`, async ({ mount, page }) => {
        const key = breakpoint as keyof typeof starts;
        await page.setViewportSize({ width: start - 1, height: 800 });
        await mount(
          <div>
            <Flex hideFrom={key} data-testid="below" />
            <Flex showFrom={key} data-testid="above" />
          </div>
        );
        await expect(page.getByTestId('below')).toHaveCSS('display', 'flex');
        await expect(page.getByTestId('above')).toHaveCSS('display', 'none');

        await page.setViewportSize({ width: start, height: 800 });
        await expect(page.getByTestId('below')).toHaveCSS('display', 'none');
        await expect(page.getByTestId('above')).toHaveCSS('display', 'flex');
      });
    }
  });

  test.describe('fractional viewport widths', () => {
    test.use({ deviceScaleFactor: 2 });

    test('an element hidden on both sides of a breakpoint stays hidden between them', async ({ mount, page }) => {
      const component = await mount(<Box show={{ base: true, sm: false, lg: true }}>Content</Box>);
      const className = (await component.getAttribute('class'))!;

      // Page viewports are whole pixels; a zoomed iframe is laid out at 1535 / 2 = 767.5px.
      const result = await page.evaluate((className) => {
        const frame = document.createElement('iframe');
        frame.style.cssText = 'width: 767.5px; height: 100px; border: 0; zoom: 2';
        document.body.append(frame);
        const frameDocument = frame.contentDocument!;
        for (const sheet of document.styleSheets) {
          const style = frameDocument.createElement('style');
          style.textContent = [...sheet.cssRules].map((rule) => rule.cssText).join('\n');
          frameDocument.head.append(style);
        }
        const target = frameDocument.createElement('div');
        target.className = className;
        frameDocument.body.append(target);
        const frameWindow = frame.contentWindow!;
        return {
          fractional: !frameWindow.matchMedia('(max-width: 767px), (min-width: 768px)').matches,
          display: frameWindow.getComputedStyle(target).display,
        };
      }, className);

      expect(result).toEqual({ fractional: true, display: 'none' });
    });
  });

  // ============================================
  // INTEGRATION WITH OTHER PROPS
  // ============================================

  test.describe('integration with other Box props', () => {
    test('responsive visibility works with padding props', async ({ mount, page }) => {
      await mount(
        <Box hideFrom="md" padding="default" data-testid="test-box">
          Padded content
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile - should be visible with padding
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();
      await expect(testBox).toHaveCSS('padding', /\d+px/);

      // Desktop - should be hidden (padding doesn't matter)
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });

    test('responsive visibility works with background props', async ({ mount, page }) => {
      await mount(
        <Box showFrom="md" background="surface" data-testid="test-box">
          Styled content
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      // Mobile - should be hidden
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeHidden();

      // Desktop - should be visible with background
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeVisible();
      // Background color should be applied
      const bgColor = await testBox.evaluate((el) => window.getComputedStyle(el).backgroundColor);
      expect(bgColor).not.toBe('rgba(0, 0, 0, 0)');
    });

    test('responsive visibility works with custom className', async ({ mount, page }) => {
      await mount(
        <Box hideFrom="md" className="custom-class" data-testid="test-box">
          Custom styled content
        </Box>
      );

      const testBox = page.getByTestId('test-box');

      await expect(testBox).toHaveClass(/custom-class/);

      // Mobile - visible
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(testBox).toBeVisible();

      // Desktop - hidden
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(testBox).toBeHidden();
    });
  });

  // ============================================
  // REAL-WORLD USE CASES
  // ============================================

  test.describe('real-world use cases', () => {
    test('responsive navigation pattern', async ({ mount, page }) => {
      await mount(
        <div>
          {/* Desktop navigation */}
          <Box showFrom="md" data-testid="desktop-nav">
            Desktop Navigation
          </Box>

          {/* Mobile menu button */}
          <Box hideFrom="md" data-testid="mobile-button">
            Mobile Menu Button
          </Box>
        </div>
      );

      const desktopNav = page.getByTestId('desktop-nav');
      const mobileButton = page.getByTestId('mobile-button');

      // Mobile viewport
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(desktopNav).toBeHidden();
      await expect(mobileButton).toBeVisible();

      // Desktop viewport
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(desktopNav).toBeVisible();
      await expect(mobileButton).toBeHidden();
    });

    test('progressive enhancement pattern', async ({ mount, page }) => {
      await mount(
        <div>
          <Box data-testid="base-feature">Base Feature</Box>
          <Box showFrom="md" data-testid="enhanced-feature">
            Enhanced Feature
          </Box>
          <Box showFrom="lg" data-testid="premium-feature">
            Premium Feature
          </Box>
        </div>
      );

      const baseFeature = page.getByTestId('base-feature');
      const enhancedFeature = page.getByTestId('enhanced-feature');
      const premiumFeature = page.getByTestId('premium-feature');

      // Mobile - only base feature
      await page.setViewportSize({ width: 640, height: 800 });
      await expect(baseFeature).toBeVisible();
      await expect(enhancedFeature).toBeHidden();
      await expect(premiumFeature).toBeHidden();

      // Tablet - base + enhanced
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(baseFeature).toBeVisible();
      await expect(enhancedFeature).toBeVisible();
      await expect(premiumFeature).toBeHidden();

      // Desktop - all features
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect(baseFeature).toBeVisible();
      await expect(enhancedFeature).toBeVisible();
      await expect(premiumFeature).toBeVisible();
    });
  });
});
