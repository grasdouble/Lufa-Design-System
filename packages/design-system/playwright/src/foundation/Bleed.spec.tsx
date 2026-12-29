/**
 * Bleed Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { BleedProps } from '@grasdouble/lufa_design-system';
import { Bleed, Container } from '@grasdouble/lufa_design-system';

import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';

type SpacingValue = 0 | 4 | 8 | 12 | 16 | 24 | 32 | 40 | 48 | 64 | 80 | 96;

const bleedCases = casesFor<BleedProps>();
const NEGATIVE_SPACING: Record<SpacingValue, string> = {
  0: '0px',
  4: `calc(${token('primitive-spacing-4')} * -1)`,
  8: `calc(${token('primitive-spacing-8')} * -1)`,
  12: `calc(${token('primitive-spacing-12')} * -1)`,
  16: `calc(${token('primitive-spacing-16')} * -1)`,
  24: `calc(${token('primitive-spacing-24')} * -1)`,
  32: `calc(${token('primitive-spacing-32')} * -1)`,
  40: `calc(${token('primitive-spacing-40')} * -1)`,
  48: `calc(${token('primitive-spacing-48')} * -1)`,
  64: `calc(${token('primitive-spacing-64')} * -1)`,
  80: `calc(${token('primitive-spacing-80')} * -1)`,
  96: `calc(${token('primitive-spacing-96')} * -1)`,
};

const CASES = [
  ...bleedCases('inline', { ...NEGATIVE_SPACING, full: 'calc(50% - 50vw)' }, (value) => ({ margin: `0px ${value}` })),
  ...bleedCases('block', NEGATIVE_SPACING, (value) => ({ margin: `${value} 0px` })),
  {
    id: 'both',
    props: { inline: 16, block: 8 } as const,
    styles: { margin: `${NEGATIVE_SPACING[8]} ${NEGATIVE_SPACING[16]}` },
  },
];

test.describe('Bleed Component', () => {
  test('should apply every inline and block value', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        {CASES.map(({ id, props }) => (
          <Bleed key={id} inline={0} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should cover the padding of its container, and the whole viewport when full', async ({ mount, page }) => {
    const component = await mount(
      <Container size="xs" paddingInline="default">
        <Bleed inline={16} data-testid="partial">
          Callout
        </Bleed>
        <Bleed inline="full" data-testid="full">
          Hero
        </Bleed>
      </Container>
    );
    const container = (await component.boundingBox())!;
    const partial = (await component.getByTestId('partial').boundingBox())!;
    const full = (await component.getByTestId('full').boundingBox())!;
    const viewport = page.viewportSize()!.width;

    expect(container.width).toBeLessThan(viewport);
    expect(partial.x).toBeCloseTo(container.x, 1);
    expect(partial.width).toBeCloseTo(container.width, 1);
    expect(full.x).toBeCloseTo(0, 1);
    expect(full.width).toBeCloseTo(viewport, 1);
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <Container paddingInline="default">
        <Bleed inline={16}>Accessible content</Bleed>
      </Container>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const inlineValues: (SpacingValue | 'full')[] = [0, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 'full'];
      const blockValues: SpacingValue[] = [0, 4, 8, 12, 16, 24, 32];
      const commonInlineValues: (SpacingValue | 'full')[] = [8, 16, 24, 32, 'full'];

      const component = await mount(
        <div
          style={{
            padding: '32px',
            background: 'var(--lufa-semantic-ui-background-page)',
            width: '1200px',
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
            Bleed Component - All Variants
          </h1>

          {/* Section 1: All Inline Bleed Values */}
          <section style={{ marginBottom: '48px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Inline Bleed - All Values
            </h2>
            <Container
              size="md"
              style={{
                backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                padding: '24px',
                border: '2px dashed var(--lufa-semantic-ui-border-default)',
                overflow: 'hidden',
              }}
            >
              <p style={{ marginBottom: '16px', fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)' }}>
                Container with constrained width
              </p>

              {inlineValues.map((value) => (
                <div key={`inline-${value}`} style={{ marginBottom: '12px' }}>
                  <p
                    style={{
                      fontSize: '11px',
                      marginBottom: '6px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-primary)',
                    }}
                  >
                    inline={typeof value === 'string' ? `"${value}"` : value}
                  </p>
                  <Bleed inline={value}>
                    <div
                      style={{
                        backgroundColor:
                          value === 'full'
                            ? 'var(--lufa-semantic-ui-background-info)'
                            : 'var(--lufa-semantic-ui-background-success)',
                        padding: '8px',
                        fontSize: '10px',
                        color:
                          value === 'full'
                            ? 'var(--lufa-semantic-ui-background-on-info)'
                            : 'var(--lufa-semantic-ui-background-on-success)',
                      }}
                    >
                      {value === 'full' ? 'Full-width bleed' : `Bleeds ${value}px`}
                    </div>
                  </Bleed>
                </div>
              ))}
            </Container>
          </section>

          {/* Section 2: All Block Bleed Values (with inline=16) */}
          <section style={{ marginBottom: '48px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Block Bleed - All Values (inline=16)
            </h2>
            <div
              style={{
                backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                padding: '24px',
                border: '2px dashed var(--lufa-semantic-ui-border-default)',
                maxWidth: '500px',
              }}
            >
              {blockValues.map((value) => (
                <div key={`block-${value}`} style={{ marginBottom: '12px' }}>
                  <p
                    style={{
                      fontSize: '11px',
                      marginBottom: '6px',
                      fontWeight: '600',
                      color: 'var(--lufa-semantic-ui-text-primary)',
                    }}
                  >
                    block={value}
                  </p>
                  <div
                    style={{
                      backgroundColor: 'var(--lufa-semantic-ui-background-page)',
                      padding: '8px',
                      marginBottom: '4px',
                      fontSize: '10px',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    Content above
                  </div>
                  <Bleed inline={16} block={value}>
                    <div
                      style={{
                        backgroundColor: 'var(--lufa-semantic-ui-background-warning)',
                        padding: '8px',
                        fontSize: '10px',
                        color: 'var(--lufa-semantic-ui-background-on-warning)',
                      }}
                    >
                      inline=16, block={value}
                    </div>
                  </Bleed>
                  <div
                    style={{
                      backgroundColor: 'var(--lufa-semantic-ui-background-page)',
                      padding: '8px',
                      marginTop: '4px',
                      fontSize: '10px',
                      color: 'var(--lufa-semantic-ui-text-secondary)',
                    }}
                  >
                    Content below
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Combined Inline + Block Variants */}
          <section style={{ marginBottom: '48px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Combined Inline + Block Variants
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '48px 24px' }}>
              {commonInlineValues.map((inlineVal) =>
                [8, 16, 24].map((blockVal) => {
                  // Create descriptive label
                  const inlineLabel =
                    inlineVal === 'full'
                      ? 'Full width'
                      : inlineVal === 8
                        ? 'Small'
                        : inlineVal === 16
                          ? 'Medium'
                          : inlineVal === 24
                            ? 'Large'
                            : inlineVal === 32
                              ? 'XLarge'
                              : `${inlineVal}px`;

                  const blockLabel =
                    blockVal === 8 ? 'Small vertical' : blockVal === 16 ? 'Medium vertical' : 'Large vertical';

                  return (
                    <div
                      key={`combo-${inlineVal}-${blockVal}`}
                      style={{
                        backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                        border: '1px solid var(--lufa-semantic-ui-border-default)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          padding: '12px',
                          borderBottom: '1px solid var(--lufa-semantic-ui-border-default)',
                          backgroundColor: 'var(--lufa-semantic-ui-background-page)',
                        }}
                      >
                        <p
                          style={{
                            fontSize: '12px',
                            fontWeight: '700',
                            margin: '0 0 4px 0',
                            color: 'var(--lufa-semantic-ui-text-primary)',
                          }}
                        >
                          {inlineLabel} + {blockLabel}
                        </p>
                        <p
                          style={{
                            fontSize: '10px',
                            margin: 0,
                            color: 'var(--lufa-semantic-ui-text-secondary)',
                            fontFamily: 'Menlo, monospace',
                          }}
                        >
                          inline={typeof inlineVal === 'string' ? `"${inlineVal}"` : inlineVal}, block={blockVal}
                        </p>
                      </div>
                      <div style={{ padding: '16px', position: 'relative' }}>
                        <div
                          style={{
                            backgroundColor: 'var(--lufa-semantic-ui-background-page)',
                            padding: '8px',
                            marginBottom: `${blockVal + 12}px`,
                            fontSize: '10px',
                            textAlign: 'center',
                            color: 'var(--lufa-semantic-ui-text-secondary)',
                          }}
                        >
                          Content above
                        </div>
                        <Bleed inline={inlineVal} block={blockVal as SpacingValue}>
                          <div
                            style={{
                              backgroundColor: 'var(--lufa-semantic-ui-background-info)',
                              padding: '12px',
                              fontSize: '10px',
                              color: 'var(--lufa-semantic-ui-background-on-info)',
                              textAlign: 'center',
                              fontWeight: '600',
                            }}
                          >
                            Bleed Zone
                          </div>
                        </Bleed>
                        <div
                          style={{
                            backgroundColor: 'var(--lufa-semantic-ui-background-page)',
                            padding: '8px',
                            marginTop: `${blockVal + 12}px`,
                            fontSize: '10px',
                            textAlign: 'center',
                            color: 'var(--lufa-semantic-ui-text-secondary)',
                          }}
                        >
                          Content below
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Section 4: Polymorphic Rendering */}
          <section style={{ marginBottom: '48px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Polymorphic Rendering (as prop)
            </h2>
            <Container
              size="md"
              style={{
                backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)',
                padding: '24px',
                border: '2px dashed var(--lufa-semantic-ui-border-default)',
              }}
            >
              <div style={{ marginBottom: '12px' }}>
                <p
                  style={{
                    fontSize: '11px',
                    marginBottom: '6px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-primary)',
                  }}
                >
                  as="div" (default)
                </p>
                <Bleed inline={16}>
                  <div
                    style={{
                      backgroundColor: 'var(--lufa-semantic-ui-background-success)',
                      padding: '8px',
                      fontSize: '10px',
                      color: 'var(--lufa-semantic-ui-background-on-success)',
                    }}
                  >
                    Default div element
                  </div>
                </Bleed>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <p
                  style={{
                    fontSize: '11px',
                    marginBottom: '6px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-primary)',
                  }}
                >
                  as="section"
                </p>
                <Bleed inline={16} as="section">
                  <div
                    style={{
                      backgroundColor: 'var(--lufa-semantic-ui-background-error)',
                      padding: '8px',
                      fontSize: '10px',
                      color: 'var(--lufa-semantic-ui-background-on-error)',
                    }}
                  >
                    Section element
                  </div>
                </Bleed>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <p
                  style={{
                    fontSize: '11px',
                    marginBottom: '6px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-primary)',
                  }}
                >
                  as="article"
                </p>
                <Bleed inline={16} as="article">
                  <div
                    style={{
                      backgroundColor: 'var(--lufa-semantic-ui-background-info)',
                      padding: '8px',
                      fontSize: '10px',
                      color: 'var(--lufa-semantic-ui-background-on-info)',
                    }}
                  >
                    Article element
                  </div>
                </Bleed>
              </div>

              <div>
                <p
                  style={{
                    fontSize: '11px',
                    marginBottom: '6px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-primary)',
                  }}
                >
                  as="figure"
                </p>
                <Bleed inline={16} as="figure">
                  <div
                    style={{
                      backgroundColor: 'var(--lufa-semantic-ui-background-warning)',
                      padding: '8px',
                      fontSize: '10px',
                      color: 'var(--lufa-semantic-ui-background-on-warning)',
                    }}
                  >
                    Figure element
                  </div>
                </Bleed>
              </div>
            </Container>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('bleed-all-variants.png');
    });
  });
});
