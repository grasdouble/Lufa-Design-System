/**
 * Text Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import type { CSSProperties } from 'react';
import { expect, test } from '@playwright/experimental-ct-react';

import type { TextProps } from '@grasdouble/lufa_design-system';
import { Text } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';

const textCases = casesFor<TextProps>();

const CASES: PropCase<TextProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      color: token('semantic-ui-text-primary'),
      'font-size': token('semantic-typography-body-default'),
      'font-weight': token('core-typography-body-font-weight'),
      'text-transform': 'none',
    },
  },
  ...textCases(
    'variant',
    {
      h1: token('semantic-typography-heading-h1'),
      h2: token('semantic-typography-heading-h2'),
      h3: token('semantic-typography-heading-h3'),
      h4: token('semantic-typography-heading-h4'),
      h5: token('semantic-typography-heading-h5'),
      h6: token('semantic-typography-heading-h6'),
      'body-large': token('semantic-typography-body-large'),
      body: token('semantic-typography-body-default'),
      'body-small': token('semantic-typography-body-small'),
      caption: token('semantic-typography-caption'),
      label: token('semantic-typography-label'),
    },
    'font-size'
  ),
  ...textCases(
    'color',
    {
      primary: token('semantic-ui-text-primary'),
      secondary: token('semantic-ui-text-secondary'),
      tertiary: token('semantic-ui-text-tertiary'),
      success: token('semantic-ui-text-success'),
      error: token('semantic-ui-text-error'),
      warning: token('semantic-ui-text-warning'),
      info: token('semantic-ui-text-info'),
      inverse: token('semantic-ui-background-on-primary'),
    },
    'color'
  ),
  ...textCases(
    'weight',
    {
      normal: token('core-typography-body-font-weight'),
      medium: token('core-typography-medium-font-weight'),
      semibold: token('core-typography-strong-font-weight'),
      bold: token('core-typography-heading-font-weight'),
    },
    'font-weight'
  ),
  ...textCases(
    'align',
    { start: 'start', left: 'left', center: 'center', right: 'right', justify: 'justify' },
    'text-align'
  ),
  ...textCases(
    'transform',
    { none: 'none', uppercase: 'uppercase', lowercase: 'lowercase', capitalize: 'capitalize' },
    'text-transform'
  ),
];

test.describe('Text Component', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Text key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test.describe('Font Family', () => {
    const families = [
      ['inherit', 'Verdana, sans-serif'],
      ['body', 'Arial, sans-serif'],
      ['heading', 'Georgia, serif'],
      ['code', 'monospace'],
    ] as const;

    for (const [fontFamily, expected] of families) {
      test(`should resolve fontFamily="${fontFamily}" through the surrounding theme`, async ({ mount }) => {
        const component = await mount(
          <div
            style={
              {
                fontFamily: 'Verdana, sans-serif',
                '--lufa-core-typography-body-font-family': 'Arial, sans-serif',
                '--lufa-core-typography-heading-font-family': 'Georgia, serif',
                '--lufa-core-typography-code-font-family': 'monospace',
              } as CSSProperties
            }
          >
            <Text as="span" fontFamily={fontFamily}>
              Theme font
            </Text>
          </div>
        );
        const text = component.locator('span');
        await expect(text).toHaveCSS('font-family', expected);
        await expect(text).not.toHaveAttribute('font-family');
        await expect(text).not.toHaveAttribute('fontfamily');
      });
    }

    test('should use the body token by default instead of the surrounding font', async ({ mount }) => {
      const component = await mount(
        <div
          style={
            {
              fontFamily: 'Verdana, sans-serif',
              '--lufa-core-typography-body-font-family': 'Arial, sans-serif',
            } as CSSProperties
          }
        >
          <Text>Default body font</Text>
          <Text as="h2" variant="body">
            Semantic heading with body appearance
          </Text>
        </div>
      );
      await expect(component.locator('p')).toHaveCSS('font-family', 'Arial, sans-serif');
      await expect(component.getByRole('heading', { level: 2 })).toHaveCSS('font-family', 'Arial, sans-serif');
    });

    test('should use the heading token for heading variants without changing HTML semantics', async ({ mount }) => {
      const component = await mount(
        <div style={{ '--lufa-core-typography-heading-font-family': 'Georgia, serif' } as CSSProperties}>
          <Text as="span" variant="h2">
            Visual heading
          </Text>
          <Text variant="h6">Small visual heading</Text>
        </div>
      );
      await expect(component.locator('span')).toHaveCSS('font-family', 'Georgia, serif');
      await expect(component.locator('p')).toHaveCSS('font-family', 'Georgia, serif');
      await expect(component.getByRole('heading')).toHaveCount(0);
    });

    test('should choose fonts independently of semantic headings and size variants', async ({ mount }) => {
      const component = await mount(
        <div
          style={
            {
              '--lufa-core-typography-body-font-family': 'Arial, sans-serif',
              '--lufa-core-typography-heading-font-family': 'Georgia, serif',
            } as CSSProperties
          }
        >
          <Text as="h2" variant="h6" fontFamily="body">
            Section heading
          </Text>
          <Text fontFamily="heading">Estimated address</Text>
        </div>
      );
      await expect(component.getByRole('heading', { name: 'Section heading', level: 2 })).toHaveCSS(
        'font-family',
        'Arial, sans-serif'
      );
      await expect(component.locator('p')).toHaveCSS('font-family', 'Georgia, serif');
      await expect(component.locator('p')).not.toHaveAttribute('role');
      await component.evaluate((element) =>
        (element as HTMLElement).style.setProperty('--lufa-core-typography-heading-font-family', 'monospace')
      );
      await expect(component.locator('p')).toHaveCSS('font-family', 'monospace');
    });
  });

  test('should pass axe in every mode of the default theme with every color', async ({ mount, page }) => {
    const colors = ['primary', 'secondary', 'tertiary', 'success', 'error', 'warning', 'info'] as const;
    await mount(
      <div>
        {colors.map((color) => (
          <Text key={color} color={color}>
            {color} text
          </Text>
        ))}
        <div style={{ backgroundColor: 'var(--lufa-semantic-interactive-action-primary-default)' }}>
          <Text color="inverse">inverse text</Text>
        </div>
      </div>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const variantValues = [
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'body-large',
        'body',
        'body-small',
        'caption',
        'label',
      ] as const;
      const colorValues = [
        'primary',
        'secondary',
        'tertiary',
        'success',
        'error',
        'warning',
        'info',
        'inverse',
      ] as const;
      const weightValues = ['normal', 'medium', 'semibold', 'bold'] as const;
      const alignValues = ['left', 'center', 'right', 'justify'] as const;
      const transformValues = ['none', 'uppercase', 'lowercase', 'capitalize'] as const;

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
            Text Component - All Variants
          </h1>

          {/* Section 1: Variant Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Variant Values
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {variantValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    variant=&quot;{value}&quot;
                  </div>
                  <Text variant={value}>The quick brown fox jumps over the lazy dog.</Text>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Color Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Color Values
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '16px',
              }}
            >
              {colorValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    color=&quot;{value}&quot;
                  </div>
                  <Text variant="body" color={value}>
                    Sample text in {value} color
                  </Text>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Weight Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Weight Values
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {weightValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    weight=&quot;{value}&quot;
                  </div>
                  <Text variant="body" weight={value}>
                    Sample text with {value} weight
                  </Text>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Align Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Align Values
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {alignValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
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
                    <Text variant="body" align={value}>
                      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut
                      labore et dolore magna aliqua.
                    </Text>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Transform Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Transform Values
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {transformValues.map((value) => (
                <div key={value}>
                  <div
                    style={{
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    transform=&quot;{value}&quot;
                  </div>
                  <Text variant="body" transform={value}>
                    The Quick Brown Fox Jumps Over The Lazy Dog
                  </Text>
                </div>
              ))}
            </div>
          </section>

          <section style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '20px', color: 'var(--lufa-semantic-ui-text-secondary)' }}>Font Families</h2>
            <div
              style={
                {
                  // Named fonts: see playwright/index.html
                  fontFamily: "'Times New Roman', serif",
                  '--lufa-core-typography-body-font-family': 'Arial, sans-serif',
                  '--lufa-core-typography-heading-font-family': 'Georgia, serif',
                  '--lufa-core-typography-code-font-family': 'Menlo, monospace',
                } as CSSProperties
              }
            >
              {(['inherit', 'body', 'heading', 'code'] as const).map((fontFamily) => (
                <Text key={fontFamily} fontFamily={fontFamily}>
                  {fontFamily}: The quick brown fox jumps over the lazy dog.
                </Text>
              ))}
            </div>
          </section>

          {/* Section 6: Combined Example */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Combined Example (Article Layout)
            </h2>
            <div
              style={{
                padding: '24px',
                border: '1px solid var(--lufa-semantic-ui-border-default)',
                borderRadius: '8px',
                background: 'var(--lufa-semantic-ui-background-surface-default)',
              }}
            >
              <Text variant="label" color="secondary" weight="semibold" transform="uppercase">
                Technology
              </Text>
              <Text variant="h2" weight="bold" style={{ marginTop: '8px' }}>
                Building Design Systems
              </Text>
              <Text variant="body" color="secondary" style={{ marginTop: '8px' }}>
                By Jane Doe • 5 min read • Jan 24, 2026
              </Text>
              <Text variant="body-large" style={{ marginTop: '16px' }}>
                Design systems have become essential for maintaining consistency across large-scale applications.
              </Text>
              <Text variant="body" color="secondary" style={{ marginTop: '12px' }}>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et
                dolore magna aliqua.
              </Text>
              <Text variant="caption" color="tertiary" align="center" style={{ marginTop: '16px' }}>
                Figure 1: Example caption text
              </Text>
            </div>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('text-all-variants.png');
    });
  });
});
