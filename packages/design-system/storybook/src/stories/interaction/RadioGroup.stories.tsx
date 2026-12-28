import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Radio, RadioGroup } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';

/**
 * RadioGroup Component - One Answer Among Several
 *
 * A fieldset with role radiogroup, named by its own label. Radio is only used inside a RadioGroup.
 *
 * ## Features
 * - ✅ Vertical and horizontal orientation
 * - ✅ Controlled and uncontrolled selection
 * - ✅ Description and error linked to the group, not repeated on each radio
 * - ✅ Required and invalid states exposed on the group
 * - ✅ Disabled through the fieldset
 */
const meta = {
  title: '6. Interaction/RadioGroup',
  component: RadioGroup,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Visible question or title; names the group',
    },
    orientation: {
      control: 'select',
      options: ['vertical', 'horizontal'],
      description: 'Direction of the options',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Visual size of the radios',
    },
    error: {
      control: 'boolean',
      description: 'Error state styling',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables every radio of the group',
    },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

// ============================================
// DEFAULT STORY
// ============================================

export const Default: Story = {
  args: { label: 'Delivery', children: <Radio value="standard" label="Standard" /> },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Default RadioGroup">
            {/*
              💡 TOKEN EDUCATION:
              Circle border: var(--lufa-semantic-interactive-border-default), shared with Checkbox
              Selected dot: currentColor, on the checked fill var(--lufa-semantic-interactive-action-primary-default)
              Legend text: the label style of the group
            */}
            <RadioGroup label="Delivery" name="delivery" defaultValue="standard">
              <Radio value="standard" label="Standard" />
              <Radio value="express" label="Express" />
            </RadioGroup>
          </PropCard>

          <CodeBlock
            code={`<RadioGroup label="Delivery" name="delivery" defaultValue="standard">
  <Radio value="standard" label="Standard" />
  <Radio value="express" label="Express" />
</RadioGroup>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// HORIZONTAL STORY
// ============================================

export const Horizontal: Story = {
  args: { label: 'Delivery', children: <Radio value="standard" label="Standard" /> },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Horizontal options">
            <RadioGroup label="Size" name="size" orientation="horizontal" defaultValue="m">
              <Radio value="s" label="S" />
              <Radio value="m" label="M" />
              <Radio value="l" label="L" />
            </RadioGroup>
          </PropCard>

          <CodeBlock
            code={`<RadioGroup label="Size" name="size" orientation="horizontal" defaultValue="m">
  <Radio value="s" label="S" />
  <Radio value="m" label="M" />
  <Radio value="l" label="L" />
</RadioGroup>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// CONTROLLED STORY
// ============================================

function ControlledDemo() {
  const [plan, setPlan] = useState('free');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <RadioGroup label="Plan" value={plan} onValueChange={setPlan}>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>
      <p>Selected: {plan}</p>
    </div>
  );
}

export const Controlled: Story = {
  args: { label: 'Delivery', children: <Radio value="standard" label="Standard" /> },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Controlled selection">
            <ControlledDemo />
          </PropCard>

          <CodeBlock
            code={`<RadioGroup label="Plan" value={plan} onValueChange={setPlan}>
  <Radio value="free" label="Free" />
  <Radio value="pro" label="Pro" />
</RadioGroup>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// WITH DESCRIPTION AND ERROR STORY
// ============================================

export const WithDescriptionAndError: Story = {
  args: { label: 'Delivery', children: <Radio value="standard" label="Standard" /> },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Required group with description and error">
            <RadioGroup
              label="Plan"
              name="plan-error"
              description="You can change your plan later in settings."
              errorMessage="Choose a plan to continue."
              required
            >
              <Radio value="free" label="Free" description="Up to three projects" />
              <Radio value="pro" label="Pro" description="Unlimited projects and support" />
            </RadioGroup>
          </PropCard>

          <CodeBlock
            code={`<RadioGroup
  label="Plan"
  description="You can change your plan later in settings."
  errorMessage="Choose a plan to continue."
  required
>
  <Radio value="free" label="Free" description="Up to three projects" />
  <Radio value="pro" label="Pro" description="Unlimited projects and support" />
</RadioGroup>`}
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
  args: { label: 'Delivery', children: <Radio value="standard" label="Standard" /> },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Disabled RadioGroup">
            <RadioGroup label="Region" name="region-disabled" disabled defaultValue="eu">
              <Radio value="eu" label="Europe" />
              <Radio value="us" label="United States" />
            </RadioGroup>
          </PropCard>

          <CodeBlock
            code={`<RadioGroup label="Region" name="region" disabled defaultValue="eu">
  <Radio value="eu" label="Europe" />
  <Radio value="us" label="United States" />
</RadioGroup>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};
