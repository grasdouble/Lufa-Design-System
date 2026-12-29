import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Switch } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';

/**
 * Switch Component - On/Off Setting
 *
 * A native checkbox exposed as a switch. Use it for settings that apply at once.
 * For a choice that is submitted with a form, use Checkbox.
 *
 * ## Features
 * - ✅ Sizes: sm, md, lg
 * - ✅ Thumb position shows the state without color
 * - ✅ Name through label, aria-label, or aria-labelledby
 * - ✅ Description and error linked as the accessible description
 */
const meta = {
  title: '6. Interaction/Switch',
  component: Switch,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Visible label; names the switch',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Visual size of the track and label',
    },
    description: {
      control: 'text',
      description: 'Supporting text below the label',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

// ============================================
// DEFAULT STORY
// ============================================

export const Default: Story = {
  args: { label: 'Dark mode' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Default Switch">
            {/*
              💡 TOKEN EDUCATION:
              Track border: var(--lufa-semantic-interactive-border-default)
              Track fill when on: var(--lufa-semantic-interactive-action-primary-default)
              Thumb: currentColor
              Label text: var(--lufa-semantic-ui-text-primary)
            */}
            <Switch label="Dark mode" />
          </PropCard>

          <CodeBlock code='<Switch label="Dark mode" />' language="jsx" title="JSX" />
        </div>
      </StoryContainer>
    );
  },
};

// ============================================
// CONTROLLED STORY
// ============================================

function ControlledDemo() {
  const [on, setOn] = useState(false);

  return (
    <Switch
      label="Email alerts"
      description={on ? 'You get one email a day.' : 'You get no email alerts.'}
      checked={on}
      onChange={(event) => setOn(event.target.checked)}
    />
  );
}

export const Controlled: Story = {
  args: { label: 'Dark mode' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Controlled with description">
            <ControlledDemo />
          </PropCard>

          <CodeBlock
            code={`<Switch
  label="Email alerts"
  checked={on}
  onChange={(event) => setOn(event.target.checked)}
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
  args: { label: 'Dark mode' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Small">
            <Switch label="Small" size="sm" />
          </PropCard>
          <PropCard label="Medium">
            <Switch label="Medium" size="md" />
          </PropCard>
          <PropCard label="Large">
            <Switch label="Large" size="lg" />
          </PropCard>

          <CodeBlock
            code={`<Switch label="Small" size="sm" />
<Switch label="Medium" size="md" />
<Switch label="Large" size="lg" />`}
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
  args: { label: 'Dark mode' },
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Disabled Switch">
            <Switch label="Locked by your administrator" disabled />
          </PropCard>

          <CodeBlock code='<Switch label="Locked by your administrator" disabled />' language="jsx" title="JSX" />
        </div>
      </StoryContainer>
    );
  },
};
