/**
 * useScrollSpy Hook - Playwright Component Tests
 *
 * Tests cover:
 * 1. Initialization - activeId defaults to the first id
 * 2. scrollTo - updates activeId immediately and calls onScroll when provided
 * 3. onScroll callback - receives the target HTMLElement and replaces the built-in animation
 * 4. Built-in scroll - eased, superseded by the next call, immediate with reduced motion
 * 5. Intersection observer - active section, lock, and sections that change
 */

import type { MountResult } from '@playwright/experimental-ct-react';
import { expect, test } from '@playwright/experimental-ct-react';

// Only JSX components here — mixing in plain values (constants, types…) causes
// Playwright CT's Babel transform to keep a require() for this module, making
// JSX resolve to the live namespace instead of importRef objects → mount error.
import {
  ChangingSectionsHarness,
  LateSectionHarness,
  MinimalHarness,
  NoOpScrollHarness,
  OnScrollTrackerHarness,
  ScrollSpyHarness,
  ShortLastSectionHarness,
} from './useScrollSpy.harness';

declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- Window declarations require interface merging.
  interface Window {
    animationFrameCalls: number;
    originalRequestAnimationFrame: typeof window.requestAnimationFrame;
  }
}

type Page = ReturnType<MountResult['page']>;

const sectionTop = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((element) => element.getBoundingClientRect().top + window.scrollY);

/** Scrolls to a section and waits until the browser has reported it to its intersection observers. */
const scrollToSection = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            // The observers created before this one have been called; one more task lets React render.
            const channel = new MessageChannel();
            channel.port1.onmessage = () => resolve();
            channel.port2.postMessage(null);
          },
          { rootMargin: '-45% 0px -45% 0px' }
        );
        observer.observe(element);
        element.scrollIntoView();
      })
  );

// -----------------------------------------------------------------------------
// TEST SUITE: Initialization
// -----------------------------------------------------------------------------

test.describe('useScrollSpy', () => {
  test.describe('Initialization', () => {
    test('should default activeId to the first id', async ({ mount }) => {
      const component = await mount(<MinimalHarness />);
      await expect(component.getByTestId('active')).toHaveText('section-a');
    });
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE: scrollTo
  // ---------------------------------------------------------------------------

  test.describe('scrollTo', () => {
    test('should update activeId immediately when called', async ({ mount }) => {
      const component = await mount(<MinimalHarness />);

      await expect(component.getByTestId('active')).toHaveText('section-a');
      await component.getByTestId('go-b').click();
      await expect(component.getByTestId('active')).toHaveText('section-b');
    });

    test('should do nothing when the target element does not exist', async ({ mount }) => {
      const component = await mount(<MinimalHarness />);

      await expect(component.getByTestId('active')).toHaveText('section-a');
      await component.getByTestId('go-missing').click();
      // activeId must remain unchanged
      await expect(component.getByTestId('active')).toHaveText('section-a');
    });

    test('should call onScroll callback with the target HTMLElement', async ({ mount }) => {
      const component = await mount(<OnScrollTrackerHarness />);

      await component.getByTestId('go-b').click();
      await expect(component.getByTestId('called-id')).toHaveText('section-b');
    });

    test('should not run built-in scroll animation when onScroll is provided', async ({ mount, page }) => {
      const component = await mount(<NoOpScrollHarness />);
      await page.evaluate(() => {
        window.animationFrameCalls = 0;
        window.originalRequestAnimationFrame = window.requestAnimationFrame;
        window.requestAnimationFrame = (...args) => {
          window.animationFrameCalls += 1;
          return window.originalRequestAnimationFrame(...args);
        };
      });

      await component.getByTestId('go-b').click();

      const animationFrameCalls = await page.evaluate(() => {
        window.requestAnimationFrame = window.originalRequestAnimationFrame;
        return window.animationFrameCalls;
      });
      expect(animationFrameCalls).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE: Built-in scroll
  // ---------------------------------------------------------------------------

  test.describe('Built-in scroll', () => {
    test('should move progressively to the section and stop at its top', async ({ mount, page }) => {
      const component = await mount(<ScrollSpyHarness scrollDuration={400} />);
      const target = await sectionTop(page, 'section-b');
      const positions = await page.evaluate(
        () =>
          new Promise<number[]>((resolve) => {
            const seen: number[] = [];
            document.querySelector<HTMLElement>('[data-testid="scroll-to-b"]')!.click();
            const end = performance.now() + 800;
            const sample = () => {
              seen.push(window.scrollY);
              if (performance.now() < end) requestAnimationFrame(sample);
              else resolve(seen);
            };
            sample();
          })
      );
      expect(positions[0]).toBe(0);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(positions.some((position) => position > target * 0.1 && position < target * 0.9)).toBe(true);
      expect(positions[positions.length - 1]).toBeCloseTo(target, 0);
      await expect(component.getByTestId('active')).toHaveText('section-b');
    });

    test('should drop the running animation when another section is requested', async ({ mount, page }) => {
      const component = await mount(<ScrollSpyHarness scrollDuration={300} />);
      const target = await sectionTop(page, 'section-c');
      await page.evaluate(() => {
        document.querySelector<HTMLElement>('[data-testid="scroll-to-b"]')!.click();
        document.querySelector<HTMLElement>('[data-testid="scroll-to-c"]')!.click();
      });
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(target, 0);
      // Long enough for the first animation to have moved the page back.
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(target, 0);
      await expect(component.getByTestId('active')).toHaveText('section-c');
    });

    for (const { label, reducedMotion, scrollDuration } of [
      { label: 'with reduced motion', reducedMotion: 'reduce', scrollDuration: 400 },
      { label: 'without a duration', reducedMotion: 'no-preference', scrollDuration: 0 },
    ] as const) {
      test(`should jump at once ${label}`, async ({ mount, page }) => {
        await page.emulateMedia({ reducedMotion });
        await mount(<ScrollSpyHarness scrollDuration={scrollDuration} />);
        const target = await sectionTop(page, 'section-b');
        const position = await page.evaluate(() => {
          document.querySelector<HTMLElement>('[data-testid="scroll-to-b"]')!.click();
          return window.scrollY;
        });
        expect(position).toBeCloseTo(target, 0);
      });
    }
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE: Intersection Observer
  // ---------------------------------------------------------------------------

  test.describe('Intersection Observer', () => {
    test('should update activeId when a section scrolls into view', async ({ mount, page }) => {
      const component = await mount(<ScrollSpyHarness />);

      await expect(component.getByTestId('active')).toHaveText('section-a');

      // Scroll the second section into view
      await page.evaluate(() => {
        document.getElementById('section-b')?.scrollIntoView();
      });

      await expect(component.getByTestId('active')).toHaveText('section-b');
    });

    test('should ignore sections during the lock and follow them again afterwards', async ({ mount, page }) => {
      // onScroll does nothing, so only the lock keeps the clicked section active. Its timer is
      // driven by the test, whatever the speed of the machine.
      const component = await mount(<ScrollSpyHarness onScroll={() => undefined} />);
      const active = component.getByTestId('active');
      await page.clock.install();
      await component.getByTestId('scroll-to-b').click();
      await expect(active).toHaveText('section-b');

      await scrollToSection(page, 'section-c');
      await expect(active).toHaveText('section-b');

      await page.clock.runFor(1000);
      await scrollToSection(page, 'section-a');
      await expect(active).toHaveText('section-a');
    });

    test('should catch up with the visible section when the lock ends', async ({ mount, page }) => {
      const component = await mount(<ScrollSpyHarness onScroll={() => undefined} />);
      await page.clock.install();
      await component.getByTestId('scroll-to-b').click();
      await scrollToSection(page, 'section-c');
      await page.clock.runFor(1000);
      await expect(component.getByTestId('active')).toHaveText('section-c');
    });

    test('should follow the new sections when the ids change', async ({ mount, page }) => {
      const component = await mount(<ChangingSectionsHarness ids={['old-a', 'old-b']} mounted={['old-a', 'old-b']} />);
      await expect(component.getByTestId('active')).toHaveText('old-a');
      await component.update(<ChangingSectionsHarness ids={['new-a', 'new-b']} mounted={['new-a', 'new-b']} />);
      await expect(component.getByTestId('active')).toHaveText('new-a');
      await scrollToSection(page, 'new-b');
      await expect(component.getByTestId('active')).toHaveText('new-b');
    });

    test('should not keep a removed id active', async ({ mount }) => {
      const mounted = ['intro', 'details', 'contact'];
      const component = await mount(<ChangingSectionsHarness ids={mounted} mounted={mounted} />);
      await expect(component.getByTestId('active')).toHaveText('intro');
      await component.update(<ChangingSectionsHarness ids={['details', 'contact']} mounted={mounted} />);
      await expect(component.getByTestId('active')).toHaveText('details');
    });

    test('should observe a section that mounts on its own after the hook', async ({ mount, page }) => {
      const component = await mount(<LateSectionHarness />);
      await component.getByRole('button', { name: 'Load' }).click();
      await scrollToSection(page, 'late');
      await expect(component.getByTestId('active')).toHaveText('late');
    });

    test('should observe the new element of a section that was replaced', async ({ mount, page }) => {
      const ids = ['intro', 'details'];
      const component = await mount(<ChangingSectionsHarness ids={ids} mounted={ids} />);
      await component.update(<ChangingSectionsHarness ids={ids} mounted={['intro']} />);
      await component.update(<ChangingSectionsHarness ids={ids} mounted={ids} />);
      await scrollToSection(page, 'details');
      await expect(component.getByTestId('active')).toHaveText('details');
    });

    for (const { label, reducedMotion, customScroll } of [
      { label: 'an animated scroll', reducedMotion: 'no-preference', customScroll: false },
      { label: 'a reduced-motion jump', reducedMotion: 'reduce', customScroll: false },
      { label: 'a custom scroll', reducedMotion: 'no-preference', customScroll: true },
    ] as const) {
      test(`should keep a last section too short for the active zone after ${label}`, async ({ mount, page }) => {
        await page.emulateMedia({ reducedMotion });
        const component = await mount(<ShortLastSectionHarness customScroll={customScroll} />);
        const active = component.getByTestId('active');
        await expect(active).toHaveText('intro');
        await component.getByRole('button', { name: 'Contact' }).click();
        await expect(active).toHaveText('contact');
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(700);
        // Longer than the lock.
        await page.waitForTimeout(600);
        await expect(active).toHaveText('contact');

        // The section in the zone has not changed, so only the scroll itself can tell that the user moved.
        await page.evaluate(() => window.scrollBy(0, -60));
        await expect(active).toHaveText('details');
      });
    }

    test('should follow the user right after a reduced-motion jump', async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const component = await mount(<ScrollSpyHarness scrollDuration={60_000} />);
      await component.getByTestId('scroll-to-b').click();
      await expect(component.getByTestId('active')).toHaveText('section-b');
      await scrollToSection(page, 'section-c');
      await expect(component.getByTestId('active')).toHaveText('section-c');
    });
  });
});
