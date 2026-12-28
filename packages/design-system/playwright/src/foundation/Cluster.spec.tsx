/**
 * Cluster Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { ClusterProps } from '@grasdouble/lufa_design-system';
import { Cluster } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, GROW, SPACING } from '../support/styles';

const clusterCases = casesFor<ClusterProps>();

const CASES: PropCase<ClusterProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      display: 'flex',
      gap: SPACING.default,
      'align-items': 'center',
      'justify-content': 'flex-start',
      flex: '0 1 auto',
    },
  },
  ...clusterCases('spacing', SPACING, 'gap'),
  ...clusterCases(
    'align',
    {
      start: 'flex-start',
      center: 'center',
      end: 'flex-end',
      baseline: 'baseline',
      stretch: 'stretch',
      // Previous words
      'flex-start': 'flex-start',
      'flex-end': 'flex-end',
    },
    'align-items'
  ),
  ...clusterCases(
    'justify',
    {
      start: 'flex-start',
      center: 'center',
      end: 'flex-end',
      'space-between': 'space-between',
      'space-around': 'space-around',
      'space-evenly': 'space-evenly',
      // Previous words
      'flex-start': 'flex-start',
      'flex-end': 'flex-end',
    },
    'justify-content'
  ),
  { id: 'grow', props: { grow: true }, styles: GROW },
];

test.describe('Cluster Component', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div style={{ height: '200px' }}>
        {CASES.map(({ id, props }) => (
          <Cluster key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should move children that do not fit to the next line', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '250px' }}>
        <Cluster>
          {['first', 'second', 'third'].map((id) => (
            <div key={id} data-testid={id} style={{ width: '100px', height: '20px' }} />
          ))}
        </Cluster>
      </div>
    );
    const first = (await component.getByTestId('first').boundingBox())!;
    const second = (await component.getByTestId('second').boundingBox())!;
    const third = (await component.getByTestId('third').boundingBox())!;
    expect(second.y).toBe(first.y);
    expect(third.x).toBe(first.x);
    expect(third.y).toBeGreaterThan(first.y + first.height);
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <Cluster as="ul">
        <li>React</li>
        <li>TypeScript</li>
      </Cluster>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const spacingValues = ['tight', 'compact', 'default', 'comfortable', 'spacious'] as const;
      const alignValues = ['flex-start', 'center', 'flex-end', 'baseline', 'stretch'] as const;
      const justifyValues = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'] as const;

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
            Cluster Component - All Variants
          </h1>

          {/* Section 1: Spacing Values */}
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
                gridTemplateColumns: 'repeat(2, 1fr)',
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
                  <div
                    style={{
                      border: '2px dashed var(--lufa-semantic-ui-border-default)',
                      padding: '8px',
                      borderRadius: '4px',
                    }}
                  >
                    <Cluster spacing={value}>
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div
                          key={i}
                          style={{
                            padding: '8px 12px',
                            background: '#8b5cf6',
                            color: 'white',
                            borderRadius: '4px',
                            textAlign: 'center',
                            fontSize: '13px',
                            fontWeight: '600',
                          }}
                        >
                          Tag {i}
                        </div>
                      ))}
                    </Cluster>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Align Values */}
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
                    <Cluster align={value} spacing="default">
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
                    </Cluster>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Justify Values */}
          <section style={{ marginBottom: '40px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Justify Values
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
                    <Cluster justify={value} spacing={value.startsWith('space') ? 'tight' : 'default'}>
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
                          Item {i}
                        </div>
                      ))}
                    </Cluster>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Use Cases */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Use Case Examples
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <div
                  style={{
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--lufa-semantic-ui-text-secondary)',
                  }}
                >
                  Tags Collection
                </div>
                <Cluster spacing="compact">
                  {['React', 'TypeScript', 'Next.js', 'Tailwind', 'GraphQL'].map((tag) => (
                    <div
                      key={tag}
                      style={{
                        padding: '6px 12px',
                        background: '#6366f1',
                        color: 'white',
                        borderRadius: '16px',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    >
                      {tag}
                    </div>
                  ))}
                </Cluster>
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
                  Button Group
                </div>
                <Cluster spacing="default" align="center">
                  <div
                    style={{
                      padding: '10px 20px',
                      background: '#6366f1',
                      color: 'white',
                      borderRadius: '6px',
                      fontWeight: '600',
                    }}
                  >
                    Save
                  </div>
                  <div
                    style={{
                      padding: '10px 20px',
                      border: '1px solid #6366f1',
                      color: '#6366f1',
                      borderRadius: '6px',
                      fontWeight: '600',
                      background: 'white',
                    }}
                  >
                    Cancel
                  </div>
                </Cluster>
              </div>
            </div>
          </section>
        </div>
      );

      await component.page().evaluate(() => document.fonts.ready);

      await expect(component).toHaveScreenshot('cluster-all-variants.png');
    });
  });
});
