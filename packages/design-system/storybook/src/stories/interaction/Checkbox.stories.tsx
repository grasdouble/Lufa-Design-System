import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Checkbox } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';

/**
 * Checkbox Component - Independent Choice
 *
 * A native checkbox with its own label, description, and error. It needs no FormField.
 *
 * ## Features
 * - ✅ Sizes: sm, md, lg
 * - ✅ Indeterminate (mixed) state, controlled through a prop
 * - ✅ Error state with a thicker border, so color is not the only cue
 * - ✅ Name through label, aria-label, or aria-labelledby
 */
const meta = {
  title: '6. Interaction/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Visible label; names the checkbox',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Visual size of the box and label',
    },
    description: {
      control: 'text',
      description: 'Supporting text below the label',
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
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

// ============================================
// DEFAULT STORY
// ============================================

export const Default: Story = {
  args: { label: 'Accept terms' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Default Checkbox">
            {/*
              💡 TOKEN EDUCATION:
              Box border: var(--lufa-semantic-interactive-border-default)
              Checked fill: var(--lufa-semantic-interactive-action-primary-default)
              Checked mark: var(--lufa-semantic-ui-background-on-primary)
              Label text: var(--lufa-semantic-ui-text-primary)
            */}
            <Checkbox label="Remember me" />
          </PropCard>

          <CodeBlock code='<Checkbox label="Remember me" />' language="jsx" title="JSX" />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// DESCRIPTION STORY
// ============================================

export const WithDescription: Story = {
  args: { label: 'Accept terms' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Checkbox with description">
            <Checkbox label="Product updates" description="About one email a month." />
          </PropCard>

          <CodeBlock
            code='<Checkbox label="Product updates" description="About one email a month." />'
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
  args: { label: 'Accept terms' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Required, with error message">
            <Checkbox
              label="I accept the terms"
              name="terms"
              required
              errorMessage="You must accept the terms to continue."
            />
          </PropCard>

          <CodeBlock
            code={`<Checkbox
  label="I accept the terms"
  name="terms"
  required
  errorMessage="You must accept the terms to continue."
/>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// INDETERMINATE STORY
// ============================================

function SelectAllDemo() {
  const [items, setItems] = useState([true, false]);
  const labels = ['Email', 'SMS'];
  const all = items.every(Boolean);
  const some = items.some(Boolean);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <Checkbox
        label="Select all"
        checked={all}
        indeterminate={some && !all}
        onChange={(event) => setItems(items.map(() => event.target.checked))}
      />
      {labels.map((label, index) => (
        <Checkbox
          key={label}
          label={label}
          checked={items[index]}
          onChange={(event) => setItems(items.map((value, i) => (i === index ? event.target.checked : value)))}
        />
      ))}
    </div>
  );
}

export const Indeterminate: Story = {
  args: { label: 'Select all' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Select all, mixed when some are checked">
            <SelectAllDemo />
          </PropCard>

          <CodeBlock
            code={`<Checkbox
  label="Select all"
  checked={all}
  indeterminate={some && !all}
  onChange={toggleAll}
/>`}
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
  args: { label: 'Accept terms' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Small">
            <Checkbox label="Small" size="sm" />
          </PropCard>
          <PropCard label="Medium">
            <Checkbox label="Medium" size="md" />
          </PropCard>
          <PropCard label="Large">
            <Checkbox label="Large" size="lg" />
          </PropCard>

          <CodeBlock
            code={`<Checkbox label="Small" size="sm" />
<Checkbox label="Medium" size="md" />
<Checkbox label="Large" size="lg" />`}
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
  args: { label: 'Accept terms' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Disabled Checkbox">
            <Checkbox label="Not available" disabled />
          </PropCard>

          <CodeBlock code='<Checkbox label="Not available" disabled />' language="jsx" title="JSX" />
        </div>
      </StoryContainer>
    );
  },
};
