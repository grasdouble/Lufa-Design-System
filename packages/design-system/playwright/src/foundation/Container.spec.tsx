import { expect, test } from '@playwright/experimental-ct-react';

import type { ContainerProps } from '@grasdouble/lufa_design-system';
import { Container } from '@grasdouble/lufa_design-system';

import type { PropCase } from '../support/styles';
import { expectAccessibleInEveryMode } from '../support/contrast';
import { casesFor, expectStyles, SPACING_OR_NONE, token } from '../support/styles';

const containerCases = casesFor<ContainerProps>();
const DEFAULT_PADDING = `0px ${token('component-container-padding-default')}`;

const CASES: PropCase<ContainerProps>[] = [
  { id: 'default', props: {}, styles: { padding: DEFAULT_PADDING } },
  { id: 'fluid', props: { fluid: true }, styles: { 'max-width': '100%' } },
  ...containerCases(
    'size',
    {
      xs: token('component-container-max-width-xs'),
      sm: token('component-container-max-width-sm'),
      md: token('component-container-max-width-md'),
      lg: token('component-container-max-width-lg'),
      xl: token('component-container-max-width-xl'),
      '2xl': token('component-container-max-width-2xl'),
    },
    'max-width'
  ),
  ...containerCases('paddingInline', SPACING_OR_NONE, (value) => ({ padding: `0px ${value}` })),
  ...containerCases('paddingBlock', SPACING_OR_NONE, (value) => ({
    'padding-top': value,
    'padding-bottom': value,
    'padding-inline': token('component-container-padding-default'),
  })),
];

test.describe('Container', () => {
  test('should apply every prop value', async ({ mount }) => {
    const component = await mount(
      <div>
        {CASES.map(({ id, props }) => (
          <Container key={id} data-testid={id} {...props} />
        ))}
      </div>
    );
    await expectStyles(component, CASES);
  });

  test('should never be wider than its parent, whatever its padding', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <Container data-testid="default">Content</Container>
        <Container fluid data-testid="fluid">
          Content
        </Container>
        <Container size="md" paddingInline="spacious" data-testid="padded">
          Content
        </Container>
      </div>
    );
    const parent = (await component.boundingBox())!;
    for (const id of ['default', 'fluid', 'padded']) {
      const box = (await component.getByTestId(id).boundingBox())!;
      expect(box.x).toBeCloseTo(parent.x, 1);
      expect(box.width).toBeCloseTo(400, 1);
    }
  });

  test('should constrain its width, padding included, and stay centered when size is provided', async ({ mount }) => {
    const component = await mount(
      <div style={{ width: '400px' }}>
        <Container size="xs" data-testid="container">
          Content
        </Container>
      </div>
    );
    const parent = (await component.boundingBox())!;
    const box = (await component.getByTestId('container').boundingBox())!;
    expect(box.width).toBeCloseTo(320, 1);
    expect(box.x - parent.x).toBeCloseTo(40, 1);
  });

  test('should pass axe in every mode of the default theme', async ({ mount, page }) => {
    await mount(<Container>Accessible Content</Container>);

    await expectAccessibleInEveryMode(page);
  });
});

test.describe('Visual Regression', () => {
  test('should match snapshot for all variants', async ({ mount }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;

    const component = await mount(
      <div style={{ backgroundColor: 'var(--lufa-semantic-ui-background-page)', padding: '32px', width: '1200px' }}>
        <h1
          style={{
            marginBottom: '24px',
            fontSize: '28px',
            fontWeight: 'bold',
            color: 'var(--lufa-semantic-ui-text-primary)',
          }}
        >
          Container Component - All Variants
        </h1>

        {/* Section 1: Default Container */}
        <section style={{ marginBottom: '40px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Default Container
          </h2>
          <Container style={{ backgroundColor: '#aaaaff', padding: '16px' }}>
            Default Container - Max width with padding
          </Container>
        </section>

        {/* Section 2: Fluid Container */}
        <section style={{ marginBottom: '40px' }}>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Fluid Container
          </h2>
          <Container fluid style={{ backgroundColor: '#aaffaa', padding: '16px' }}>
            Fluid Container - 100% width
          </Container>
        </section>

        {/* Section 3: Size Variants */}
        <section>
          <h2
            style={{
              marginBottom: '16px',
              fontSize: '20px',
              fontWeight: '600',
              color: 'var(--lufa-semantic-ui-text-secondary)',
            }}
          >
            Size Variants
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {sizes.map((size) => (
              <div key={size}>
                <p style={{ fontSize: '12px', color: 'var(--lufa-semantic-ui-text-secondary)', marginBottom: '8px' }}>
                  size=&quot;{size}&quot;
                </p>
                <Container size={size} style={{ backgroundColor: '#ffaaaa', padding: '16px' }}>
                  Container {size}
                </Container>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
    await expect(component).toHaveScreenshot('container-all-variants.png');
  });
});
