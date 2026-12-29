import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Link, Text } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';
import { STORY_COLORS } from '../../constants/storyColors';

/**
 * Link - Inline Anchor Component
 *
 * A flexible, polymorphic inline link component for embedding styled anchors
 * inside text content. Uses DS tokens exclusively and inherits font properties
 * from the surrounding context.
 *
 * ## Features
 * - ✅ Two visual variants: underline, plain
 * - ✅ Four functional colors (primary, secondary, tertiary, inverse)
 * - ✅ Underlined at rest; the line thickens on hover and keyboard focus (underline variant)
 * - ✅ Auto rel="noopener noreferrer" for target="_blank"
 * - ✅ Accessible: native `<a>` semantics with visible focus ring
 * - ✅ Polymorphic `as` prop for router link integration
 * - ✅ Inherits font-size and font-weight from parent context
 * - ✅ Token-based design (semantic layer tokens)
 */
const meta = {
  title: '5. Content/Link',
  component: Link,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    // Polymorphic
    as: {
      control: 'select',
      options: ['a', 'span', 'button'],
      description: 'HTML element or component to render (polymorphic)',
      table: {
        category: 'Polymorphic',
        type: { summary: 'ElementType' },
        defaultValue: { summary: 'a' },
      },
    },

    // Content
    href: {
      control: 'text',
      description: 'Destination URL',
      table: {
        category: 'Link',
        type: { summary: 'string' },
      },
    },
    target: {
      control: 'select',
      options: ['_self', '_blank'],
      description: 'Where to open the linked URL',
      table: {
        category: 'Link',
        type: { summary: "'_self' | '_blank'" },
        defaultValue: { summary: '_self' },
      },
    },
    rel: {
      control: 'text',
      description: 'Rel attribute (auto "noopener noreferrer" when target="_blank")',
      table: {
        category: 'Link',
        type: { summary: 'string' },
      },
    },

    // Variants
    variant: {
      control: 'select',
      options: ['underline', 'plain'],
      description: 'Visual style variant',
      table: {
        category: 'Variants',
        type: { summary: "'underline' | 'plain'" },
        defaultValue: { summary: 'underline' },
      },
    },
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'tertiary', 'inverse'],
      description: 'Link color',
      table: {
        category: 'Variants',
        type: { summary: 'ColorValue' },
        defaultValue: { summary: 'primary' },
      },
    },

    // Standard
    children: {
      control: 'text',
      table: { category: 'Content', type: { summary: 'ReactNode' } },
    },
    className: {
      control: 'text',
      table: { category: 'Advanced', type: { summary: 'string' } },
    },
  },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

// ============================================
// PLAYGROUND
// ============================================

/**
 * ## Playground
 *
 * Interactive playground to experiment with all Link props.
 */
export const Playground: Story = {
  args: {
    href: 'https://github.com/grasdouble/Lufa-Design-System',
    target: '_blank',
    variant: 'underline',
    children: 'Lufa Design System',
  },
  render: (args) => {
    return (
      <StoryContainer>
        <div
          style={{
            padding: '32px',
            background: STORY_COLORS.themed.background.surface,
            borderRadius: '8px',
          }}
        >
          <Text as="p" variant="body">
            Visit the <Link {...args} /> on GitHub.
          </Text>
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// PROP: VARIANT
// ============================================

/**
 * ## Prop: `variant`
 *
 * Controls the visual style of the link.
 *
 * - **`underline`**: colored text, underlined at rest; the line thickens on hover and keyboard focus
 * - **`plain`**: no underline, color only — only for navigation, breadcrumbs, footers and lists of links, never inside body text (WCAG 1.4.1)
 */
export const PropVariant: Story = {
  render: () => {
    const variants = [
      {
        value: 'underline' as const,
        description: 'Underlined at rest; the line thickens on hover and keyboard focus',
      },
      {
        value: 'plain' as const,
        description: 'No underline, color only — for navigation and lists of links, never inside body text',
      },
    ];

    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '32px' }}>
          {variants.map(({ value, description }) => (
            <div key={value} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <PropCard label="">
                {value === 'plain' ? (
                  <nav aria-label="Variant example">
                    <Link href="https://example.com" variant={value}>
                      {value} link
                    </Link>
                  </nav>
                ) : (
                  <Text as="p" variant="body">
                    Example with{' '}
                    <Link href="https://example.com" variant={value}>
                      {value} link
                    </Link>{' '}
                    inside a paragraph.
                  </Text>
                )}
              </PropCard>
              <div style={{ fontSize: '12px', color: STORY_COLORS.themed.text.secondary }}>
                variant="{value}" — {description}
              </div>
            </div>
          ))}

          <CodeBlock
            code={`// Underline — underlined at rest, thicker line on hover and focus
<Link href="https://example.com" variant="underline">Underline link</Link>

// Plain — no underline, color only; navigation only
<Link href="https://example.com" variant="plain">Plain link</Link>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// PROP: COLOR
// ============================================

/**
 * ## Prop: `color`
 *
 * Controls the link color. Uses dedicated link tokens for `primary`
 * to ensure visual distinction from surrounding text.
 *
 * When not specified, defaults to `'primary'`.
 */
export const PropColor: Story = {
  render: () => {
    const colors = [
      { value: 'primary' as const, label: 'Primary' },
      { value: 'secondary' as const, label: 'Secondary' },
      { value: 'tertiary' as const, label: 'Tertiary' },
      { value: 'inverse' as const, label: 'Inverse' },
    ];

    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
          {colors.map(({ value, label }) => (
            <div key={value} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '100px', fontSize: '12px', color: STORY_COLORS.themed.text.secondary }}>
                color="{value}"
              </div>
              {value === 'inverse' ? (
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'var(--lufa-semantic-interactive-action-primary-default)',
                  }}
                >
                  <Link href="https://example.com" color={value}>
                    {label} link on primary
                  </Link>
                </div>
              ) : (
                <Link href="https://example.com" color={value}>
                  {label} link
                </Link>
              )}
            </div>
          ))}

          <CodeBlock
            code={`<Link href="https://example.com" color="primary">Primary</Link>
<Link href="https://example.com" color="secondary">Secondary</Link>
<Link href="https://example.com" color="tertiary">Tertiary</Link>
<Link href="https://example.com" color="inverse">Inverse</Link>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// PROP: TARGET
// ============================================

/**
 * ## Prop: `target`
 *
 * Where to open the linked URL.
 *
 * When `target="_blank"`, `rel="noopener noreferrer"` is automatically applied
 * for security (prevents tab-nabbing). Override with an explicit `rel` prop.
 */
export const PropTarget: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '32px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <PropCard label="">
              <Text as="p" variant="body">
                Internal link:{' '}
                <Link href="https://example.com" target="_self">
                  opens in same tab
                </Link>
              </Text>
            </PropCard>
            <div style={{ fontSize: '12px', color: STORY_COLORS.themed.text.secondary }}>
              target="_self" — no rel attribute added
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <PropCard label="">
              <Text as="p" variant="body">
                External link:{' '}
                <Link href="https://github.com" target="_blank">
                  opens in new tab
                </Link>
              </Text>
            </PropCard>
            <div style={{ fontSize: '12px', color: STORY_COLORS.themed.text.secondary }}>
              target="_blank" — auto adds rel="noopener noreferrer" for security
            </div>
          </div>

          <CodeBlock
            code={`// Internal link — no rel added automatically
<Link href="/about" target="_self">About</Link>

// External link — rel="noopener noreferrer" added automatically
<Link href="https://github.com" target="_blank">GitHub</Link>

// Override rel manually
<Link href="https://example.com" target="_blank" rel="noopener">Custom rel</Link>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// INLINE USAGE
// ============================================

/**
 * ## Inline Usage
 *
 * The Link component is designed to be used inline inside `<Text>` components.
 * It inherits font-size and font-weight from the parent context.
 */
export const InlineUsage: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '32px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Text as="p" variant="body-large">
              My work is split between{' '}
              <Link href="https://github.com/noofreuuuh" target="_blank">
                noofreuuuh
              </Link>{' '}
              and{' '}
              <Link href="https://github.com/smouillour" target="_blank">
                smouillour
              </Link>
              .
            </Text>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Text as="p" variant="body" color="secondary">
              Built with{' '}
              <Link href="https://react.dev" target="_blank" color="secondary">
                React
              </Link>{' '}
              and the{' '}
              <Link href="https://github.com/grasdouble/Lufa-Design-System" target="_blank" color="secondary">
                Lufa Design System
              </Link>
              .
            </Text>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Text as="p" variant="body-small">
              Read the <Link href="/docs">documentation</Link> or check the <Link href="/changelog">changelog</Link>.
            </Text>
          </div>

          <CodeBlock
            code={`import { Link, Text } from '@grasdouble/lufa_design-system';

<Text as="p" variant="body-large">
  My work is split between{' '}
  <Link href="https://github.com/noofreuuuh" target="_blank">
    noofreuuuh
  </Link>{' '}
  and{' '}
  <Link href="https://github.com/smouillour" target="_blank">
    smouillour
  </Link>.
</Text>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

/** Secondary inline actions retain native button semantics and keyboard behavior. */
export const InlineAction: Story = {
  render: function InlineActionDemo() {
    const [activated, setActivated] = useState(false);
    return (
      <StoryContainer>
        <div style={{ padding: '32px' }}>
          <Text as="p" variant="body">
            Estimated address: 1 Example Street.{' '}
            <Link as="button" onClick={() => setActivated(true)}>
              Confirm address
            </Link>
          </Text>
          {activated && <Text role="status">Address confirmed.</Text>}
          <Text as="p" variant="body">
            <Link as="button" disabled>
              Unavailable action
            </Link>
          </Text>
          <CodeBlock
            code='<Link as="button" onClick={handleAction}>Confirm address</Link>'
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};
