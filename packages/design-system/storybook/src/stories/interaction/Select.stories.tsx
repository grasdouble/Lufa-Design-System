import type { Meta, StoryObj } from '@storybook/react-vite';

import { FormField, Select } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';

/**
 * Select Component - Single-choice List
 *
 * A native select with Lufa styling. The placeholder is an empty first option, not a label.
 *
 * ## Features
 * - ✅ Sizes: sm, md, lg, matching Input
 * - ✅ Native options and optgroups; no multiple selection
 * - ✅ Error state with an inner second line, so color is not the only cue
 * - ✅ Chevron hidden from assistive technology
 * - ✅ Accessible name through FormField, Label, or aria-label
 */
const meta = {
  title: '6. Interaction/Select',
  component: Select,
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Visual size, as on Input',
    },
    placeholder: {
      control: 'text',
      description: 'Text of the empty first option',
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
} satisfies Meta<typeof Select>;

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
          <PropCard label="Default Select">
            {/*
              💡 TOKEN EDUCATION:
              Background: var(--lufa-component-input-background-default)
              Text: var(--lufa-component-input-text-default)
              Border: var(--lufa-component-input-border-default)
              Chevron: inherits the text color of the select
            */}
            <FormField label="Country" required>
              <Select name="country" placeholder="Choose a country">
                <option value="fr">France</option>
                <option value="de">Germany</option>
                <option value="us">United States</option>
              </Select>
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Country" required>
  <Select name="country" placeholder="Choose a country">
    <option value="fr">France</option>
    <option value="de">Germany</option>
    <option value="us">United States</option>
  </Select>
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
// GROUPS STORY
// ============================================

export const Groups: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Options in optgroup">
            <FormField label="Office">
              <Select defaultValue="paris">
                <optgroup label="Europe">
                  <option value="paris">Paris</option>
                  <option value="berlin">Berlin</option>
                </optgroup>
                <optgroup label="Americas">
                  <option value="austin">Austin</option>
                </optgroup>
              </Select>
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<Select defaultValue="paris">
  <optgroup label="Europe">
    <option value="paris">Paris</option>
    <option value="berlin">Berlin</option>
  </optgroup>
  <optgroup label="Americas">
    <option value="austin">Austin</option>
  </optgroup>
</Select>`}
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
              <Select size="sm" placeholder="Choose">
                <option value="a">Option A</option>
              </Select>
            </FormField>
          </PropCard>
          <PropCard label="Medium">
            <FormField label="Medium">
              <Select size="md" placeholder="Choose">
                <option value="a">Option A</option>
              </Select>
            </FormField>
          </PropCard>
          <PropCard label="Large">
            <FormField label="Large">
              <Select size="lg" placeholder="Choose">
                <option value="a">Option A</option>
              </Select>
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<Select size="sm" placeholder="Choose">…</Select>
<Select size="md" placeholder="Choose">…</Select>
<Select size="lg" placeholder="Choose">…</Select>`}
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
            <FormField label="Plan" errorMessage="Choose a plan to continue.">
              <Select placeholder="Choose a plan">
                <option value="free">Free</option>
                <option value="pro">Pro</option>
              </Select>
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Plan" errorMessage="Choose a plan to continue.">
  <Select placeholder="Choose a plan">
    <option value="free">Free</option>
    <option value="pro">Pro</option>
  </Select>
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
          <PropCard label="Disabled Select">
            <FormField label="Region">
              <Select disabled defaultValue="eu">
                <option value="eu">Europe</option>
              </Select>
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Region">
  <Select disabled defaultValue="eu">
    <option value="eu">Europe</option>
  </Select>
</FormField>`}
            language="jsx"
            title="JSX"
          />
        </div>
      </StoryContainer>
    );
  },
};
