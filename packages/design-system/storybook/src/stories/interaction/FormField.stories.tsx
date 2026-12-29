import type { ComponentPropsWithoutRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { FormField, Input, useFormFieldControl } from '@grasdouble/lufa_design-system';

import { CodeBlock, PropCard, StoryContainer } from '../../components/helpers';
import { STORY_COLORS } from '../../constants/storyColors';

/**
 * FormField Component - Labeled Form Field
 *
 * Composes a visible label, supporting text, a validation message, and one form control.
 * Links the label, description, and error to the control so assistive technology reads them together.
 *
 * ## Features
 * - ✅ Label with an optional required marker
 * - ✅ Description and error message linked through `aria-describedby`
 * - ✅ `aria-invalid` set when an error message is present
 * - ✅ Custom controls built on `useFormFieldControl`
 */
const meta = {
  title: '6. Interaction/FormField',
  component: FormField,
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    label: 'Email address',
    children: <Input type="email" placeholder="name@example.com" />,
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Visible label linked to the control',
    },
    description: {
      control: 'text',
      description: 'Supporting text linked through aria-describedby',
    },
    errorMessage: {
      control: 'text',
      description: 'Validation message. Sets aria-invalid on the control',
    },
    required: {
      control: 'boolean',
      description: 'Marks the control as required',
    },
  },
} satisfies Meta<typeof FormField>;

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
          <PropCard label='label="Email address"'>
            <FormField label="Email address">
              <Input type="email" placeholder="name@example.com" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Email address">
  <Input type="email" placeholder="name@example.com" />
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
// PROP: DESCRIPTION
// ============================================

export const WithDescription: Story = {
  name: 'Description',
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label='description="We send your receipts to this address."'>
            <FormField label="Email address" description="We send your receipts to this address.">
              <Input type="email" placeholder="name@example.com" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Email address" description="We send your receipts to this address.">
  <Input type="email" placeholder="name@example.com" />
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
// PROP: ERROR
// ============================================

export const WithError: Story = {
  name: 'Error',
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label='errorMessage="Use 3 to 20 letters or numbers."'>
            <FormField label="Username" errorMessage="Use 3 to 20 letters or numbers.">
              <Input defaultValue="a!" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Username" errorMessage="Use 3 to 20 letters or numbers.">
  <Input defaultValue="a!" />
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
// PROP: REQUIRED
// ============================================

export const Required: Story = {
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="required">
            <FormField label="Full name" required>
              <Input placeholder="Ada Lovelace" />
            </FormField>
          </PropCard>

          <CodeBlock
            code={`<FormField label="Full name" required>
  <Input placeholder="Ada Lovelace" />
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
// PATTERN: CUSTOM SELECT CONTROL
// ============================================

function CountrySelect(props: ComponentPropsWithoutRef<'select'>) {
  const { controlProps } = useFormFieldControl(props);
  return <select {...props} {...controlProps} />;
}

export const CustomSelectControl: Story = {
  name: 'Custom select control',
  render: () => {
    return (
      <StoryContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <PropCard label="Custom control built on useFormFieldControl">
            <FormField label="Country" description="Used for tax calculation.">
              <CountrySelect defaultValue="fr">
                <option value="fr">France</option>
                <option value="de">Germany</option>
                <option value="us">United States</option>
              </CountrySelect>
            </FormField>
          </PropCard>

          <CodeBlock
            code={`function CountrySelect(props: ComponentPropsWithoutRef<'select'>) {
  const { controlProps } = useFormFieldControl(props);
  return <select {...props} {...controlProps} />;
}

<FormField label="Country" description="Used for tax calculation.">
  <CountrySelect defaultValue="fr">
    <option value="fr">France</option>
    <option value="de">Germany</option>
    <option value="us">United States</option>
  </CountrySelect>
</FormField>`}
            language="tsx"
            title="TSX"
          />
          <p style={{ color: STORY_COLORS.themed.text.secondary, margin: 0 }}>
            Spread controlProps last so the label, description, and invalid state reach the native select.
          </p>
        </div>
      </StoryContainer>
    );
  },
};
