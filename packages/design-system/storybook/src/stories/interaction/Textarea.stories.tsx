import type { Meta, StoryObj } from '@storybook/react-vite';

import { FormField, Textarea } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';

/**
 * Textarea Component - Multi-line Text Field
 *
 * A native textarea with the label, description, and error composition of Input.
 *
 * ## Features
 * - ✅ Sizes: sm, md, lg, matching Input
 * - ✅ Error state with an inner second line, so color is not the only cue
 * - ✅ Optional autoGrow; browsers without field-sizing keep the height of rows
 * - ✅ Accessible name through FormField, Label, or aria-label
 */
const meta = {
  title: '6. Interaction/Textarea',
  component: Textarea,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Visual size, as on Input',
    },
    rows: {
      control: 'number',
      description: 'Visible lines; the minimum height with autoGrow',
    },
    resize: {
      control: 'select',
      options: ['vertical', 'none'],
      description: 'Whether the user can change the height',
    },
    autoGrow: {
      control: 'boolean',
      description: 'Grows with its content',
    },
    error: {
      control: 'boolean',
      description: 'Error state styling',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
  },
} satisfies Meta<typeof Textarea>;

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
          <PropCard label="Default Textarea">
            {/*
              💡 TOKEN EDUCATION:
              Background: var(--lufa-component-input-background-default)
              Text: var(--lufa-component-input-text-default)
              Border: var(--lufa-component-input-border-default)
              Focus Border: var(--lufa-component-input-border-focus)
            */}
            <FormField label="Message" description="Sent to our support team.">
              <Textarea />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Message" description="Sent to our support team.">
  <Textarea />
</FormField>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// SIZES STORY
// ============================================

export const Sizes: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Small">
            <FormField label="Small">
              <Textarea size="sm" />
            </FormField>
          </PropCard>
          <PropCard label="Medium">
            <FormField label="Medium">
              <Textarea size="md" />
            </FormField>
          </PropCard>
          <PropCard label="Large">
            <FormField label="Large">
              <Textarea size="lg" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<Textarea size="sm" />
<Textarea size="md" />
<Textarea size="lg" />`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// AUTO-GROW STORY
// ============================================

export const AutoGrow: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Auto-grow, minimum two rows">
            <FormField label="Bio" description="Shown on your profile.">
              <Textarea autoGrow rows={2} />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Bio" description="Shown on your profile.">
  <Textarea autoGrow rows={2} />
</FormField>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// ERROR STORY
// ============================================

export const Error: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Error with message">
            {/*
              💡 TOKEN EDUCATION:
              Border: var(--lufa-component-input-border-error)
              Background: var(--lufa-component-input-background-error)
              Message: linked through aria-describedby by FormField
            */}
            <FormField label="Message" errorMessage="Write at least 20 characters.">
              <Textarea defaultValue="Hi" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Message" errorMessage="Write at least 20 characters.">
  <Textarea defaultValue="Hi" />
</FormField>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// DISABLED STORY
// ============================================

export const Disabled: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Disabled Textarea">
            <FormField label="Notes">
              <Textarea disabled defaultValue="Locked" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Notes">
  <Textarea disabled defaultValue="Locked" />
</FormField>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};
