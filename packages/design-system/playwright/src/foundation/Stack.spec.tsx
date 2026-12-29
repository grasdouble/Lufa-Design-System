/**
 * Stack Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { StackProps } from '@grasdouble/lufa_design-system';
import { Stack } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, GROW, SPACING_OR_NONE } from '../support/styles';

const stackCases = casesFor<StackProps>();

const CASES: PropCase<StackProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      display: 'flex',
      'flex-direction': 'column',
      'flex-wrap': 'nowrap',
      gap: SPACING_OR_NONE.default,
      'align-items': 'stretch',
      'justify-content': 'flex-start',
      flex: '0 1 auto',
    },
  },
  ...stackCases('direction', { vertical: 'column', horizontal: 'row' }, 'flex-direction'),
  ...stackCases('spacing', SPACING_OR_NONE, 'gap'),
  ...stackCases(
    'align',
    { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' },
    'align-items'
  ),
  ...stackCases(
    'justify',
    {
      start: 'flex-start',
      center: 'center',
      end: 'flex-end',
      'space-between': 'space-between',
      'space-around': 'space-around',
      'space-evenly': 'space-evenly',
    },
    'justify-content'
  ),
  { id: 'wrap', props: { wrap: true }, styles: { 'flex-wrap': 'wrap' } },
  { id: 'grow', props: { grow: true }, styles: GROW },
  { id: 'grow and wrap', props: { grow: true, wrap: true }, styles: { 'flex-wrap': 'wrap', flex: '0 1 auto' } },
];

test.describe('Stack Component', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div style={{ height: '200px' }}>
        {CASES.map(({ id, props }) => (
          <Stack key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('supports responsive direction at DS breakpoints', async ({ mount, page }) => {
    const component = await mount(
      <Stack direction={{ base: 'vertical', md: 'horizontal' }}>
        <div>First</div>
        <div>Second</div>
      </Stack>
    );

    await page.setViewportSize({ width: 500, height: 900 });
    await expect(component).toHaveCSS('flex-direction', 'column');

    await page.setViewportSize({ width: 800, height: 900 });
    await expect(component).toHaveCSS('flex-direction', 'row');
  });

  test('uses the default vertical direction when a responsive map omits base', async ({ mount, page }) => {
    const component = await mount(
      <Stack direction={{ md: 'horizontal' }}>
        <div>First</div>
        <div>Second</div>
      </Stack>
    );

    await page.setViewportSize({ width: 500, height: 900 });
    await expect(component).toHaveCSS('flex-direction', 'column');

    await page.setViewportSize({ width: 800, height: 900 });
    await expect(component).toHaveCSS('flex-direction', 'row');
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <Stack as="ul">
        <li>First</li>
        <li>Second</li>
      </Stack>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const directionValues = ['vertical', 'horizontal'] as const;
      const spacingValues = ['none', 'tight', 'compact', 'default', 'comfortable', 'spacious'] as const;
      const alignValues = ['start', 'center', 'end', 'stretch', 'baseline'] as const;
      const justifyValues = ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'] as const;

      const component = await mount(
        <div
          style={{
            padding: '32px',
            background: 'var(--lufa-semantic-ui-background-page)',
            width: 'min(900px, calc(100vw - 64px))',
          }}
        >
          <h1
            style={{
              marginBottom: '24px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: 'var(--lufa-semantic-ui-text-primary)',
            }}
          >
            Stack Component - All Variants
          </h1>

          {/* Section 1: Direction Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Direction Values
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {directionValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    direction=&quot;{value}&quot;
                  </div>
                  <Stack direction={value} spacing="default">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        style={{
                          padding: '12px',
                          background: '#6366f1',
                          color: 'white',
                          borderRadius: '6px',
                          fontWeight: '600',
                          minWidth: '80px',
                          textAlign: 'center',
                        }}
                      >
                        Item {i}
                      </div>
                    ))}
                  </Stack>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Spacing Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Spacing Values
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '24px',
              }}
            >
              {spacingValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    spacing=&quot;{value}&quot;
                  </div>
                  <Stack spacing={value}>
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        style={{
                          padding: '8px',
                          background: '#8b5cf6',
                          color: 'white',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontSize: '13px',
                        }}
                      >
                        {i}
                      </div>
                    ))}
                  </Stack>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Align Values (horizontal direction) */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Align Values (horizontal direction)
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {alignValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    align=&quot;{value}&quot;
                  </div>
                  <div
                    style={{
                      border: '2px dashed var(--lufa-semantic-ui-border-default)',
                      padding: '8px',
                      borderRadius: '4px',
                    }}
                  >
                    <Stack direction="horizontal" align={value} spacing="default">
                      <div
                        style={{
                          padding: '12px',
                          background: '#ec4899',
                          color: 'white',
                          borderRadius: '6px',
                          height: '40px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        40px
                      </div>
                      <div
                        style={{
                          padding: '12px',
                          background: '#f97316',
                          color: 'white',
                          borderRadius: '6px',
                          height: '60px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        60px
                      </div>
                      <div
                        style={{
                          padding: '12px',
                          background: '#eab308',
                          color: 'white',
                          borderRadius: '6px',
                          height: '50px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        50px
                      </div>
                    </Stack>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Justify Values (horizontal direction) */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Justify Values (horizontal direction)
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {justifyValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    justify=&quot;{value}&quot;
                  </div>
                  <div
                    style={{
                      border: '2px dashed var(--lufa-semantic-ui-border-default)',
                      padding: '8px',
                      borderRadius: '4px',
                    }}
                  >
                    <Stack
                      direction="horizontal"
                      justify={value}
                      spacing={value.startsWith('space') ? 'none' : 'default'}
                    >
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          style={{
                            padding: '12px 16px',
                            background: '#10b981',
                            color: 'white',
                            borderRadius: '6px',
                            fontWeight: '600',
                          }}
                        >
                          {i}
                        </div>
                      ))}
                    </Stack>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Wrap Example */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Wrap Example
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <div
                  style={{
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-secondary)',
                  }}
                >
                  wrap={'{false}'} (default)
                </div>
                <div
                  style={{
                    border: '2px dashed var(--lufa-semantic-ui-border-default)',
                    padding: '8px',
                    borderRadius: '4px',
                    width: '100%',
                  }}
                >
                  <Stack direction="horizontal" wrap={false} spacing="default">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <div
                        key={i}
                        style={{
                          padding: '12px 16px',
                          background: '#06b6d4',
                          color: 'white',
                          borderRadius: '6px',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Item {i}
                      </div>
                    ))}
                  </Stack>
                </div>
              </div>
              <div>
                <div
                  style={{
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-secondary)',
                  }}
                >
                  wrap={'{true}'}
                </div>
                <div
                  style={{
                    border: '2px dashed var(--lufa-semantic-ui-border-default)',
                    padding: '8px',
                    borderRadius: '4px',
                    width: '100%',
                  }}
                >
                  <Stack direction="horizontal" wrap spacing="default">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <div
                        key={i}
                        style={{
                          padding: '12px 16px',
                          background: '#06b6d4',
                          color: 'white',
                          borderRadius: '6px',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Item {i}
                      </div>
                    ))}
                  </Stack>
                </div>
              </div>
            </div>
          </section>

          {/* Section 6: Composition Example */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Composition Example (Form Layout)
            </h2>
            <Stack spacing="comfortable">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '14px', fontWeight: '600' }}>Name</label>
                <div
                  style={{
                    padding: '8px',
                    border: '1px solid var(--lufa-semantic-ui-border-default)',
                    borderRadius: '6px',
                    background: 'var(--lufa-semantic-ui-background-surface-default)',
                  }}
                >
                  Input field
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '14px', fontWeight: '600' }}>Email</label>
                <div
                  style={{
                    padding: '8px',
                    border: '1px solid var(--lufa-semantic-ui-border-default)',
                    borderRadius: '6px',
                    background: 'var(--lufa-semantic-ui-background-surface-default)',
                  }}
                >
                  Input field
                </div>
              </div>
              <Stack direction="horizontal" spacing="compact" justify="end">
                <div
                  style={{
                    padding: '8px 16px',
                    border: '1px solid var(--lufa-semantic-ui-border-default)',
                    borderRadius: '6px',
                    background: 'white',
                    fontWeight: '600',
                  }}
                >
                  Cancel
                </div>
                <div
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    background: '#6366f1',
                    color: 'white',
                    fontWeight: '600',
                  }}
                >
                  Submit
                </div>
              </Stack>
            </Stack>
          </section>

          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Responsive direction (base vertical, md horizontal)
            </h2>
            <Stack
              data-testid="responsive-direction-example"
              direction={{ base: 'vertical', md: 'horizontal' }}
              spacing="default"
              style={{ width: '320px', maxWidth: '100%' }}
            >
              {['First', 'Second', 'Third'].map((item) => (
                <div
                  key={item}
                  style={{
                    padding: '12px',
                    background: '#6366f1',
                    color: 'white',
                    borderRadius: '6px',
                    fontWeight: '600',
                    minWidth: '80px',
                    textAlign: 'center',
                  }}
                >
                  {item}
                </div>
              ))}
            </Stack>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      const page = component.page();
      const originalViewport = page.viewportSize();
      const responsiveDirection = component.getByTestId('responsive-direction-example');
      const viewportExamples: { width: number; label: string; screenshot: string }[] = [];

      for (const viewport of [
        { width: 500, label: '500px · vertical' },
        { width: 800, label: '800px (md) · horizontal' },
      ]) {
        await page.setViewportSize({ width: viewport.width, height: 900 });
        const screenshot = await responsiveDirection.screenshot();
        viewportExamples.push({ ...viewport, screenshot: screenshot.toString('base64') });
      }

      if (originalViewport) await page.setViewportSize(originalViewport);

      await page.evaluate(async (examples) => {
        const target = document.querySelector('[data-testid="responsive-direction-example"]');
        if (!target) throw new Error('Responsive Stack fixture was not found');

        const comparison = document.createElement('div');
        comparison.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';

        for (const example of examples) {
          const panel = document.createElement('figure');
          panel.style.cssText = 'min-width:0;margin:0;padding:6px;border:1px solid #94a3b8;background:#fff';

          const caption = document.createElement('figcaption');
          caption.textContent = example.label;
          caption.style.cssText = 'margin-bottom:6px;font:600 11px system-ui,sans-serif;color:#334155';

          const image = document.createElement('img');
          image.src = `data:image/png;base64,${example.screenshot}`;
          image.alt = '';
          image.style.cssText = 'display:block;width:100%;height:auto';

          panel.append(caption, image);
          comparison.append(panel);
        }

        target.replaceWith(comparison);
        await Promise.all(Array.from(comparison.querySelectorAll('img'), (image) => image.decode()));
      }, viewportExamples);

      await expect(component).toHaveScreenshot('stack-all-variants.png');
    });
  });
});
