import type { Meta, StoryObj } from '@storybook/react-vite';

import { FormField, Input } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';
import { STORY_COLORS } from '../../constants/storyColors';

/**
 * Input Component - Text Input Field
 *
 * A versatile text input component for capturing user data.
 * Supports various states including error, disabled, and full width layouts.
 *
 * ## Features
 * - ✅ States: Default, Focus, Error, Read-only, Disabled
 * - ✅ Semantic token usage for borders and backgrounds
 * - ✅ Layout options: Full width or default
 * - ✅ Accessible focus rings
 * - ✅ Accessible label, description, and error composition with `FormField`
 */
const meta = {
  title: '6. Interaction/Input',
  component: Input,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Visual size: padding, minimum height, and text size',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
    error: {
      control: 'boolean',
      description: 'Error state styling',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
    fullWidth: {
      control: 'boolean',
      description: 'Stretch to container width',
    },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

// ============================================
// DEFAULT STORY
// ============================================

export const Default: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Default Input">
            {/*
              💡 TOKEN EDUCATION:
              Background: var(--lufa-component-input-background-default)
              Text: var(--lufa-component-input-text-default)
              Border: var(--lufa-component-input-border-default)
              Focus Border: var(--lufa-component-input-border-focus)
              Border Radius: var(--lufa-component-input-border-radius)
            */}
            <Input placeholder="Type something..." />
          </PropCard>

          <CodeBlock code='<Input placeholder="Type something..." />' language="jsx" title="JSX" />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// PROP: STATES
// ============================================

export const States: Story = {
  name: 'States (Error / Disabled)',
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Error State */}
          <div>
            <h3
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: STORY_COLORS.themed.text.primary,
                textTransform: 'uppercase',
                marginBottom: '16px',
              }}
            >
              Error State
            </h3>
            <PropCard label="error={true}">
              <Input error placeholder="Invalid input..." defaultValue="Invalid value" />
            </PropCard>
          </div>

          {/* Disabled State */}
          <div>
            <h3
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: STORY_COLORS.themed.text.primary,
                textTransform: 'uppercase',
                marginBottom: '16px',
              }}
            >
              Disabled State
            </h3>
            <PropCard label="disabled={true}">
              <Input disabled placeholder="Cannot type here..." />
            </PropCard>
          </div>

          <CodeBlock
            code={`{/* Error state */}
<Input error placeholder="Invalid input..." />

{/* Disabled state */}
<Input disabled placeholder="Cannot type here..." />`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

export const AccessibleFormField: Story = {
  name: 'Composition: FormField',
  render: () => (
    <StoryContainer>
      <div style={{ maxWidth: '500px' }}>
        <FormField
          label="Email address"
          description="Use the address associated with your account."
          errorMessage="Enter a valid email address."
          required
        >
          <Input type="email" defaultValue="invalid" />
        </FormField>
        <CodeBlock
          code={`<FormField
  label="Email address"
  description="Use the address associated with your account."
  errorMessage="Enter a valid email address."
  required
>
  <Input type="email" />
</FormField>`}
          language="jsx"
          title="JSX"
        />
      </div>
    </StoryContainer>
  ),
};

export const Sizes: Story = {
  render: () => (
    <StoryContainer>
      <div style={{ display: 'grid', gap: 'var(--lufa-semantic-ui-spacing-default)' }}>
        {(['sm', 'md', 'lg'] as const).map((size) => (
          <FormField key={size} label={`Size: ${size}`}>
            <Input size={size} placeholder="Type a value" />
          </FormField>
        ))}
      </div>
      <CodeBlock code={'<Input size="sm" />\n<Input size="md" />\n<Input size="lg" />'} language="jsx" title="JSX" />
    </StoryContainer>
  ),
};

export const ReadOnly: Story = {
  name: 'State: readOnly',
  render: () => (
    <StoryContainer>
      <FormField label="Order number" description="Read-only values can be selected and copied but not edited.">
        <Input readOnly defaultValue="LF-2048" />
      </FormField>
      <CodeBlock code='<Input readOnly defaultValue="LF-2048" />' language="jsx" title="JSX" />
    </StoryContainer>
  ),
};

// ============================================
// PROP: FULL WIDTH
// ============================================

export const FullWidth: Story = {
  name: 'Prop: fullWidth',
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="fullWidth={true}">
            <div
              style={{
                width: '100%',
                maxWidth: '500px',
                border: `1px dashed ${STORY_COLORS.themed.border.default}`,
                padding: '10px',
              }}
            >
              <Input fullWidth placeholder="I fill the container" />
            </div>
          </PropCard>

          <CodeBlock
            code={`<div style={{ width: '500px' }}>
  <Input fullWidth placeholder="I fill the container" />
</div>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};
