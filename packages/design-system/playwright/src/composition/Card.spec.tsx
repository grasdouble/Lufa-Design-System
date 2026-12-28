/**
 * Card Component - Playwright Component Tests
 *
 * Every prop value is compared with the styles its token resolves to. The element contract
 * (tag, ref, HTML attributes, class name) is covered in ElementContract.spec.tsx.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import type { CardProps } from '@grasdouble/lufa_design-system';
import { Card, Container, Link, Text } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, token } from '../support/styles';

const cardCases = casesFor<CardProps>();
const scale = (property: string) => ({
  sm: token(`component-card-${property}-sm`),
  md: token(`component-card-${property}-md`),
  lg: token(`component-card-${property}-lg`),
});

const CASES: PropCase<CardProps>[] = [
  {
    id: 'default',
    props: {},
    styles: {
      padding: token('component-card-padding-md'),
      'border-radius': token('component-card-border-radius-md'),
      'box-shadow': token('component-card-shadow-none'),
      border: `${token('semantic-ui-border-width-thin')} solid ${token('component-card-border')}`,
      'background-color': token('component-card-background'),
      color: token('semantic-ui-text-primary'),
      overflow: 'hidden',
    },
  },
  ...cardCases('padding', scale('padding'), 'padding'),
  ...cardCases('radius', scale('border-radius'), 'border-radius'),
  ...cardCases('shadow', { none: token('component-card-shadow-none'), ...scale('shadow') }, 'box-shadow'),
];

test.describe('Card', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Card key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should pass axe in every mode of the default theme with every text color', async ({ mount, page }) => {
    const colors = ['primary', 'secondary', 'tertiary', 'success', 'error', 'warning', 'info'] as const;
    await mount(
      <Card>
        {colors.map((color) => (
          <Text key={color} color={color}>
            {color} text
          </Text>
        ))}
        <Text>
          Read <Link href="#details">the details</Link> first.
        </Text>
      </Card>
    );
    await expectAccessibleInEveryMode(page);
  });

  test.describe('Visual Regression', () => {
    test('should match snapshot for all variants', async ({ mount }) => {
      const component = await mount(
        <Container>
          <Text variant="h1">Card Component - All Variants</Text>
          <h1
            style={{
              marginBottom: '24px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: 'var(--lufa-semantic-ui-text-primary)',
            }}
          >
            Card Component - All Variants
          </h1>

          {/* Section 1: Default Card */}
          <section style={{ marginBottom: '24px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Default
            </h2>
            <Card>
              <Text>Default Card Content</Text>
            </Card>
          </section>

          {/* Section 2: Card with Multiple Children */}
          <section style={{ marginBottom: '24px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              With Multiple Elements
            </h2>
            <Card>
              <Text variant="h3" weight="bold">
                Card Title
              </Text>
              <Text variant="body" color="secondary" style={{ marginTop: '8px' }}>
                This is the card body with some descriptive text about the content.
              </Text>
              <Text variant="caption" color="tertiary" style={{ marginTop: '12px' }}>
                Footer information
              </Text>
            </Card>
          </section>

          {/* Section 3: Token scales */}
          <section style={{ marginBottom: '24px' }}>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              Token Scales
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <Card padding="sm" radius="sm" shadow="none">
                <Text as="h3">Compact</Text>
                <Text color="secondary">Small padding and radius, no shadow.</Text>
              </Card>
              <Card padding="md" radius="md" shadow="sm">
                <Text as="h3">Standard</Text>
                <Text color="secondary">Medium padding and radius, subtle shadow.</Text>
              </Card>
              <Card padding="lg" radius="lg" shadow="md">
                <Text as="h3">Spacious</Text>
                <Text color="secondary">Large padding and radius, medium shadow.</Text>
              </Card>
            </div>
          </section>

          {/* Section 4: Polymorphic (as section) */}
          <section>
            <h2
              style={{
                marginBottom: '16px',
                fontSize: '20px',
                fontWeight: '600',
                color: 'var(--lufa-semantic-ui-text-secondary)',
              }}
            >
              As Section Element
            </h2>
            <Card as="section">
              <Text>Card rendered as section element</Text>
            </Card>
          </section>
        </Container>
      );

      await component.page().evaluate(() => document.fonts.ready);
      await expect(component).toHaveScreenshot('card-all-variants.png');
    });
  });
});
