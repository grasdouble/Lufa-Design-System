import { expect, test } from '@playwright/experimental-ct-react';

import type { SpinnerProps } from '@grasdouble/lufa_design-system';
import { Button, Spinner } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode, paintedContrast, UI_CONTRAST } from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';
import { SpinnerStatusHarness } from './Spinner.harness';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

const CASES = casesFor<SpinnerProps>()('size', { xs: 'xs', sm: 'sm', md: 'md', lg: 'lg', xl: 'xl' }, (size) => ({
  width: token(`component-shared-icon-size-${size}`),
  height: token(`component-shared-icon-size-${size}`),
}));

test.describe('Spinner', () => {
  test('should be a status region that contains its label', async ({ mount }) => {
    const component = await mount(
      <div>
        <Spinner label="Loading results" />
      </div>
    );
    await expect(component.getByRole('status')).toHaveText('Loading results');
    await expect(component.locator('svg')).toHaveCount(1);
    await expect(component.locator('[aria-hidden="true"] > svg')).toHaveCount(1);
  });

  test('should add its label after the region is in the document, and update it', async ({ mount }) => {
    const component = await mount(<SpinnerStatusHarness />);
    // Not by role: the output that shows the log is a status region too.
    const spinner = component.locator('[role="status"]');
    await component.getByRole('button', { name: 'Load', exact: true }).click();
    await expect(spinner).toHaveText('Loading results');
    await expect(component.getByTestId('log')).toHaveText('region added, region changed');
    await component.getByRole('button', { name: 'Load more' }).click();
    await expect(spinner).toHaveText('Loading more results');
    await expect(component.getByTestId('log')).toHaveText('region added, region changed, region changed');
  });

  test('should expose nothing when decorative', async ({ mount }) => {
    const component = await mount(
      <p>
        <Spinner decorative /> Loading results
      </p>
    );
    await expect(component).toMatchAriaSnapshot('- paragraph: Loading results');
    await expect(component.locator('svg')).toBeVisible();
  });

  test('should apply every size, medium by default', async ({ mount }) => {
    const component = await mount(
      <div>
        <Spinner decorative data-testid="default" />
        {CASES.map(({ id, props }) => (
          <Spinner key={id} decorative data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, [...CASES, { ...CASES.find(({ props }) => props.size === 'md')!, id: 'default' }]);
  });

  test('should be centered on the text next to it', async ({ mount }) => {
    const component = await mount(
      <div style={{ font: '16px/24px sans-serif' }}>
        {(['xs', 'sm', 'md'] as const).map((size) => (
          <p key={size}>
            <Spinner decorative size={size} data-testid={size} /> <span>xxx</span>
          </p>
        ))}
      </div>
    );
    const offsets = await component.locator('p').evaluateAll((lines) =>
      lines.map((line) => {
        const canvas = document.createElement('canvas').getContext('2d')!;
        canvas.font = getComputedStyle(line).font;
        const baseline = line.appendChild(document.createElement('i'));
        baseline.style.display = 'inline-block';
        const middleOfText =
          baseline.getBoundingClientRect().bottom - canvas.measureText('x').actualBoundingBoxAscent / 2;
        const glyph = line.querySelector('svg')!.getBoundingClientRect();
        return Math.abs(glyph.y + glyph.height / 2 - middleOfText);
      })
    );
    for (const offset of offsets) expect(offset).toBeLessThanOrEqual(1);
  });

  test('should pass its class name and native props to its root', async ({ mount }) => {
    const component = await mount(
      <div>
        <Spinner label="Loading" id="spinner" className="consumer" style={{ opacity: 0.5 }} />
      </div>
    );
    const spinner = component.getByRole('status');
    await expect(spinner).toHaveAttribute('id', 'spinner');
    await expect(spinner).toHaveClass(/consumer/);
    await expect(spinner).toHaveCSS('opacity', '0.5');
  });

  test('should not extend the scroll area of its container with its hidden label', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '100px', height: '40px', overflow: 'auto' }}>
        <Spinner label="Loading a list of results that has a very long name" />
      </div>
    );
    await expect(component.getByRole('status')).not.toBeEmpty();
    const overflow = await component.evaluate((element) => [
      element.scrollWidth - element.clientWidth,
      element.scrollHeight - element.clientHeight,
    ]);
    expect(overflow).toEqual([0, 0]);
  });
});

test.describe('Spinner motion', () => {
  test('should turn at the speed of a loading Button, with the same drawing', async ({ mount }) => {
    const component = await mount(
      <div>
        <Spinner decorative size="sm" />
        <Button loading>Saving</Button>
      </div>
    );
    const [spinner, button] = await component.locator('svg').evaluateAll((icons) =>
      icons.map((icon) => {
        const { animationDuration, animationIterationCount, animationTimingFunction, width } = getComputedStyle(icon);
        return {
          drawing: icon.innerHTML,
          motion: icon.getAnimations().map(({ playState }) => playState),
          animationDuration,
          animationIterationCount,
          animationTimingFunction,
          width,
        };
      })
    );
    expect(spinner).toEqual(button);
    expect(spinner).toMatchObject({
      animationDuration: '1s',
      animationIterationCount: 'infinite',
      motion: ['running'],
    });
  });

  test('should stay visible and still with reduced motion', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(
      <div>
        <Spinner label="Loading" />
      </div>
    );
    await expect(component.locator('svg')).toBeVisible();
    expect(await component.locator('svg').evaluate((icon) => icon.getAnimations().length)).toBe(0);
  });
});

test.describe('Spinner colors', () => {
  test('should pass axe in every mode', async ({ mount, page }) => {
    await mount(
      <div>
        <Spinner label="Loading results" />
        <p>
          <Spinner decorative size="sm" /> Loading more
        </p>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  test('should take the color of the text around it, also in forced colors', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(
      <div style={{ color: 'var(--lufa-semantic-ui-text-error)' }}>
        <Spinner decorative />
      </div>
    );
    const color = await component.evaluate((element) => getComputedStyle(element).color);
    await expect(component.locator('svg')).toHaveCSS('stroke', color);
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    expect(await paintedContrast(component.locator('svg'), 'color', 'surrounding')).toBeGreaterThanOrEqual(UI_CONTRAST);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const component = await mount(
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          padding: '32px',
          width: '600px',
          backgroundColor: 'var(--lufa-semantic-ui-background-page)',
          color: 'var(--lufa-semantic-ui-text-primary)',
        }}
      >
        {SIZES.map((size) => (
          <Spinner key={size} size={size} label={size} />
        ))}
        <span>
          <Spinner decorative size="xs" /> With text
        </span>
      </div>
    );
    await expect(component).toHaveScreenshot('spinner-all-variants.png');
  });
});
