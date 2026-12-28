import { expect, test } from '@playwright/experimental-ct-react';

import type { FlexProps } from '@grasdouble/lufa_design-system';
import { Flex } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, GROW, SPACING_OR_NONE } from '../support/styles';

const flexCases = casesFor<FlexProps>();

const CASES: PropCase<FlexProps>[] = [
  { id: 'default', props: {}, styles: { display: 'flex', flex: '0 1 auto' } },
  { id: 'inline', props: { inline: true }, styles: { display: 'inline-flex' } },
  ...flexCases(
    'direction',
    { row: 'row', column: 'column', 'row-reverse': 'row-reverse', 'column-reverse': 'column-reverse' },
    'flex-direction'
  ),
  ...flexCases('wrap', { nowrap: 'nowrap', wrap: 'wrap', 'wrap-reverse': 'wrap-reverse' }, 'flex-wrap'),
  ...flexCases(
    'justify',
    {
      start: 'flex-start',
      end: 'flex-end',
      center: 'center',
      'space-between': 'space-between',
      'space-around': 'space-around',
      'space-evenly': 'space-evenly',
      // Previous words
      between: 'space-between',
      around: 'space-around',
      evenly: 'space-evenly',
    },
    'justify-content'
  ),
  ...flexCases(
    'align',
    { start: 'flex-start', end: 'flex-end', center: 'center', baseline: 'baseline', stretch: 'stretch' },
    'align-items'
  ),
  ...flexCases('gap', SPACING_OR_NONE, 'gap'),
  { id: 'grow', props: { grow: true }, styles: GROW },
  {
    id: 'grow and wrap',
    props: { grow: true, wrap: 'wrap' },
    styles: { 'flex-wrap': 'wrap', flex: '0 1 auto' },
  },
];

test.describe('Flex', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div style={{ height: '200px' }}>
        {CASES.map(({ id, props }) => (
          <Flex key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(
      <Flex>
        <span>Valid text</span>
      </Flex>
    );
    await expectAccessibleInEveryMode(page);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const directions = ['row', 'column', 'row-reverse', 'column-reverse'] as const;
    const gaps = ['none', 'tight', 'compact', 'default', 'comfortable', 'spacious'] as const;

    const component = await mount(
      <div style={{ padding: '32px', backgroundColor: 'var(--lufa-semantic-ui-background-page)', width: '800px' }}>
        <h1
          style={{
            marginBottom: '24px',
            fontSize: '28px',
            fontWeight: 'bold',
            color: 'var(--lufa-semantic-ui-text-primary)',
          }}
        >
          Flex Component - All Variants
        </h1>

        {/* Section 1: Directions */}
        <section style={{ marginBottom: '40px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Directions
          </h2>
          {directions.map((direction) => (
            <div key={direction} style={{ marginBottom: '16px' }}>
              <p style={{ fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)', marginBottom: '8px' }}>
                direction=&quot;{direction}&quot;
              </p>
              <Flex
                direction={direction}
                style={{ border: '1px solid var(--lufa-semantic-ui-border-default)', padding: '8px' }}
              >
                <div style={{ background: 'red', width: 40, height: 40 }}>1</div>
                <div style={{ background: 'blue', width: 40, height: 40 }}>2</div>
                <div style={{ background: 'green', width: 40, height: 40 }}>3</div>
              </Flex>
            </div>
          ))}
        </section>

        {/* Section 2: Gap Values */}
        <section>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Gap Values
          </h2>
          {gaps.map((gap) => (
            <div key={gap} style={{ marginBottom: '16px' }}>
              <p style={{ fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)', marginBottom: '8px' }}>
                gap=&quot;{gap}&quot;
              </p>
              <Flex gap={gap} style={{ border: '1px solid var(--lufa-semantic-ui-border-default)', padding: '8px' }}>
                <div style={{ background: 'red', width: 30, height: 30 }} />
                <div style={{ background: 'blue', width: 30, height: 30 }} />
                <div style={{ background: 'green', width: 30, height: 30 }} />
              </Flex>
            </div>
          ))}
        </section>
      </div>
    );
    await expect(component).toHaveScreenshot('flex-all-variants.png');
  });
});
