/**
 * Box Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { BoxProps } from '@grasdouble/lufa_design-system';
import { Box } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, GROW, SPACING_OR_NONE, token } from '../support/styles';

const boxCases = casesFor<BoxProps>();

const PROP_GROUPS: Record<string, PropCase<BoxProps>[]> = {
  padding: [
    ...boxCases('padding', SPACING_OR_NONE, 'padding'),
    ...boxCases('paddingX', SPACING_OR_NONE, (value) => ({ padding: `0px ${value}` })),
    ...boxCases('paddingY', SPACING_OR_NONE, (value) => ({ padding: `${value} 0px` })),
    ...boxCases('paddingTop', SPACING_OR_NONE, (value) => ({ padding: `${value} 0px 0px` })),
    ...boxCases('paddingRight', SPACING_OR_NONE, (value) => ({ padding: `0px ${value} 0px 0px` })),
    ...boxCases('paddingBottom', SPACING_OR_NONE, (value) => ({ padding: `0px 0px ${value}` })),
    ...boxCases('paddingLeft', SPACING_OR_NONE, (value) => ({ padding: `0px 0px 0px ${value}` })),
    {
      id: 'a side wins over its axis, which wins over padding',
      props: { paddingTop: 'none', paddingRight: 'none', paddingX: 'tight', paddingY: 'compact', padding: 'spacious' },
      styles: { padding: `0px 0px ${SPACING_OR_NONE.compact} ${SPACING_OR_NONE.tight}` },
    },
  ],
  margin: [
    ...boxCases('margin', SPACING_OR_NONE, 'margin'),
    ...boxCases('marginX', SPACING_OR_NONE, (value) => ({ margin: `0px ${value}` })),
    ...boxCases('marginY', SPACING_OR_NONE, (value) => ({ margin: `${value} 0px` })),
    ...boxCases('marginTop', SPACING_OR_NONE, (value) => ({ margin: `${value} 0px 0px` })),
    ...boxCases('marginRight', SPACING_OR_NONE, (value) => ({ margin: `0px ${value} 0px 0px` })),
    ...boxCases('marginBottom', SPACING_OR_NONE, (value) => ({ margin: `0px 0px ${value}` })),
    ...boxCases('marginLeft', SPACING_OR_NONE, (value) => ({ margin: `0px 0px 0px ${value}` })),
    {
      id: 'a side wins over its axis, which wins over margin',
      props: { marginTop: 'none', marginRight: 'none', marginX: 'tight', marginY: 'compact', margin: 'spacious' },
      styles: { margin: `0px 0px ${SPACING_OR_NONE.compact} ${SPACING_OR_NONE.tight}` },
    },
  ],
  background: boxCases(
    'background',
    {
      page: token('semantic-ui-background-page'),
      surface: token('semantic-ui-background-surface-default'),
      success: token('semantic-ui-background-success'),
      error: token('semantic-ui-background-error'),
      warning: token('semantic-ui-background-warning'),
      info: token('semantic-ui-background-info'),
      overlay: token('semantic-ui-overlay-backdrop'),
      'on-primary': token('semantic-ui-background-on-primary'),
      'on-secondary': token('semantic-ui-background-on-secondary'),
      'on-success': token('semantic-ui-background-on-success'),
      'on-error': token('semantic-ui-background-on-error'),
      'on-warning': token('semantic-ui-background-on-warning'),
      'on-info': token('semantic-ui-background-on-info'),
    },
    'background-color'
  ),
  border: [
    ...boxCases(
      'borderRadius',
      {
        none: '0px',
        small: token('semantic-ui-border-radius-small'),
        default: token('semantic-ui-border-radius-default'),
        medium: token('semantic-ui-border-radius-medium'),
        large: token('semantic-ui-border-radius-large'),
        full: token('semantic-ui-border-radius-full'),
      },
      'border-radius'
    ),
    ...boxCases(
      'borderWidth',
      {
        none: '0px',
        thin: token('semantic-ui-border-width-thin'),
        medium: token('semantic-ui-border-width-medium'),
        thick: token('semantic-ui-border-width-thick'),
      },
      (value) => ({ 'border-width': value, 'border-style': value === '0px' ? 'none' : 'solid' })
    ),
    ...boxCases(
      'borderColor',
      {
        default: token('semantic-ui-border-default'),
        strong: token('semantic-ui-border-strong'),
        success: token('semantic-ui-border-success'),
        error: token('semantic-ui-border-error'),
        warning: token('semantic-ui-border-warning'),
        info: token('semantic-ui-border-info'),
      },
      'border-color'
    ),
    {
      id: 'width and color together',
      props: { borderWidth: 'medium', borderColor: 'error' },
      styles: { border: `${token('semantic-ui-border-width-medium')} solid ${token('semantic-ui-border-error')}` },
    },
  ],
  display: boxCases(
    'display',
    {
      block: 'block',
      'inline-block': 'inline-block',
      flex: 'flex',
      'inline-flex': 'inline-flex',
      grid: 'grid',
      none: 'none',
    },
    'display'
  ),
  'default and grow': [
    {
      id: 'default',
      props: {},
      styles: { display: 'block', flex: '0 1 auto', padding: '0px', 'background-color': 'transparent' },
    },
    { id: 'grow', props: { grow: true }, styles: GROW },
  ],
};

test.describe('Box Component', () => {
  test.describe('Shadow', () => {
    const shadows = ['small', 'medium', 'large', 'extra-large'] as const;
    for (const shadow of shadows) {
      test(`should resolve shadow="${shadow}" through theme tokens`, async ({ mount }) => {
        const component = await mount(
          <div style={{ [`--lufa-semantic-ui-shadow-${shadow}`]: '0px 3px 9px 0px rgb(10, 20, 30)' }}>
            <Box as="section" aria-label="Elevated surface" shadow={shadow}>
              Content
            </Box>
          </div>
        );
        const surface = component.getByRole('region', { name: 'Elevated surface' });
        await expect(surface).toHaveCSS('box-shadow', 'rgb(10, 20, 30) 0px 3px 9px 0px');
        await expect(surface).not.toHaveAttribute('shadow');
        await component.evaluate(
          (element, token) => (element as HTMLElement).style.setProperty(token, '0px 6px 12px 0px rgb(30, 20, 10)'),
          `--lufa-semantic-ui-shadow-${shadow}`
        );
        await expect(surface).toHaveCSS('box-shadow', 'rgb(30, 20, 10) 0px 6px 12px 0px');
      });
    }

    test('should explicitly remove a shadow with shadow="none"', async ({ mount }) => {
      const component = await mount(
        <div>
          <style>{':where(.existing-shadow) { box-shadow: 0 3px 9px black; }'}</style>
          <Box shadow="none" className="existing-shadow">
            Flat surface
          </Box>
        </div>
      );
      await expect(component.locator('.existing-shadow')).toHaveCSS('box-shadow', 'none');
      await expect(component.locator('.existing-shadow')).not.toHaveAttribute('shadow');
    });

    test('should leave existing shadows intact when shadow is omitted', async ({ mount }) => {
      const component = await mount(<Box style={{ boxShadow: '0px 3px 9px black' }}>Existing surface</Box>);
      await expect(component).toHaveCSS('box-shadow', 'rgb(0, 0, 0) 0px 3px 9px 0px');
    });
  });

  for (const [group, cases] of Object.entries(PROP_GROUPS)) {
    test(`should apply every ${group} value`, async ({ mount }) => {
      const component = await mount(
        <div style={{ height: '200px' }}>
          {cases.map(({ id, props }) => (
            <Box key={id} data-testid={id} {...props} />
          ))}
        </div>
      );
      await expectStyles(component, cases);
    });
  }

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    const surfaces = ['page', 'surface', 'success', 'error', 'warning', 'info'] as const;
    await mount(
      <div>
        {surfaces.map((background) => (
          <Box key={background} as="section" aria-label={background} background={background}>
            Text on {background}
          </Box>
        ))}
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const paddingValues = ['none', 'tight', 'compact', 'default', 'comfortable', 'spacious'] as const;
      const marginValues = ['none', 'tight', 'compact', 'default', 'comfortable', 'spacious'] as const;
      const backgroundValues = [
        'page',
        'surface',
        'success',
        'error',
        'warning',
        'info',
        'overlay',
        'on-primary',
        'on-secondary',
      ] as const;
      const borderRadiusValues = ['none', 'small', 'default', 'medium', 'large', 'full'] as const;
      const borderWidthValues = ['none', 'thin', 'medium', 'thick'] as const;
      const borderColorValues = ['default', 'strong', 'success', 'error', 'warning', 'info'] as const;
      const displayValues = ['block', 'inline-block', 'flex', 'inline-flex', 'grid'] as const;

      const component = await mount(
        <div
          style={{
            padding: '32px',
            background: 'var(--lufa-semantic-ui-background-page)',
            width: '900px',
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
            Box Component - All Variants
          </h1>

          {/* Section 1: Padding Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Padding Values
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
              }}
            >
              {paddingValues.map((value) => (
                <Box key={value} padding={value} background="surface" borderWidth="thin" borderColor="default">
                  {value}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 2: Margin Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Margin Values
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                padding: '8px',
              }}
            >
              {marginValues.map((value) => (
                <Box
                  key={value}
                  margin={value}
                  padding="default"
                  background="surface"
                  borderWidth="thin"
                  borderColor="default"
                >
                  {value}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 3: Background Colors */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Background Colors
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
              }}
            >
              {backgroundValues.map((value) => (
                <Box key={value} background={value} padding="default" borderWidth="thin" borderColor="default">
                  {value}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 4: Border Radius */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Border Radius
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
              }}
            >
              {borderRadiusValues.map((value) => (
                <Box
                  key={value}
                  borderRadius={value}
                  padding="default"
                  background="surface"
                  borderWidth="thin"
                  borderColor="default"
                >
                  {value}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 5: Border Width */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Border Width
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '16px',
              }}
            >
              {borderWidthValues.map((value) => (
                <Box key={value} borderWidth={value} borderColor="default" padding="default" background="surface">
                  {value}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 6: Border Color */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Border Color
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
              }}
            >
              {borderColorValues.map((value) => (
                <Box key={value} borderColor={value} borderWidth="medium" padding="default" background="surface">
                  {value}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 7: Display Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Display Values
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {displayValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '4px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    {value}:
                  </div>
                  <Box display={value} background="surface" padding="compact" borderWidth="thin" borderColor="default">
                    <Box padding="compact" background="info">
                      Child 1
                    </Box>
                    <Box padding="compact" background="warning">
                      Child 2
                    </Box>
                  </Box>
                </div>
              ))}
            </div>
          </section>

          <section style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '20px', color: 'var(--lufa-semantic-ui-text-secondary)' }}>Shadows</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px', padding: '24px' }}>
              {(['none', 'small', 'medium', 'large', 'extra-large'] as const).map((shadow) => (
                <Box key={shadow} shadow={shadow} padding="comfortable" background="surface" borderRadius="medium">
                  {shadow}
                </Box>
              ))}
            </div>
          </section>

          {/* Section 8: Card Composition Example */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Composition Example (Card)
            </h2>
            <Box
              padding="comfortable"
              background="surface"
              borderRadius="medium"
              borderWidth="thin"
              borderColor="default"
            >
              <Box as="header" marginBottom="default">
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>Card Title</h3>
              </Box>
              <Box marginBottom="default">
                <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5' }}>
                  Card content with comfortable padding and medium border radius.
                </p>
              </Box>
              <Box as="footer" display="flex">
                <Box padding="compact" background="on-primary" borderRadius="small">
                  Action 1
                </Box>
                <Box padding="compact" background="on-secondary" borderRadius="small" marginLeft="compact">
                  Action 2
                </Box>
              </Box>
            </Box>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('box-all-variants.png');
    });
  });
});
