/**
 * Type Tests for Form Controls
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import { useRef } from 'react';

import { Checkbox, FormField, Radio, RadioGroup, Select, Switch, Textarea } from '../interaction';

export function ChoiceNameTests({ optional }: { optional?: string }) {
  // ✅ One of the three ways to name the control
  <Checkbox label="Remember me" />;
  <Checkbox label={<strong>Remember me</strong>} />;
  <Checkbox aria-label="Select row 4" />;
  <Checkbox aria-labelledby="row-4" />;
  <Switch label="Dark mode" />;
  <Radio value="a" aria-label="Option A" />;

  // @ts-expect-error A checkbox needs a name.
  <Checkbox />;
  // @ts-expect-error A switch needs a name.
  <Switch />;
  // @ts-expect-error A radio needs a name.
  <Radio value="a" />;
  // @ts-expect-error A description is not a name.
  <Checkbox description="Help" />;
  // @ts-expect-error `null` renders no label.
  <Checkbox label={null} />;
  // @ts-expect-error `false` renders no label.
  <Checkbox label={false} />;
  // @ts-expect-error The label could be undefined.
  <Switch label={optional} />;
  // @ts-expect-error `aria-label` would replace the visible label.
  <Checkbox label="Remember me" aria-label="Something else" />;
  // @ts-expect-error `aria-labelledby` would replace the visible label.
  <Switch label="Dark mode" aria-labelledby="other" />;
  // @ts-expect-error The label is a prop, not children.
  <Checkbox>Remember me</Checkbox>;
}

export function ChoiceNativePropTests() {
  <Checkbox label="A" name="a" value="1" checked onChange={(event) => event.target.checked} indeterminate required />;
  <Switch label="A" defaultChecked disabled error errorMessage="Required" size="lg" />;

  // @ts-expect-error HTML ignores `readonly` on a checkbox.
  <Checkbox label="A" readOnly />;
  // @ts-expect-error The type is fixed.
  <Checkbox label="A" type="radio" />;
  // @ts-expect-error The role is fixed.
  <Switch label="A" role="checkbox" />;
  // @ts-expect-error `size` is the visual size.
  <Checkbox label="A" size={3} />;
  // @ts-expect-error The browser exposes the checked state.
  <Checkbox label="A" aria-checked="mixed" />;
  // @ts-expect-error A switch has no mixed state.
  <Switch label="A" indeterminate />;
}

export function RadioTests() {
  <RadioGroup label="Delivery" name="delivery" defaultValue="a" orientation="horizontal" required disabled size="sm">
    <Radio value="a" label="A" description="3 days" disabled size="lg" />
  </RadioGroup>;
  <RadioGroup label="Delivery" value="a" onValueChange={(value: string) => value} error errorMessage="Choose one">
    <Radio value="a" label="A" />
  </RadioGroup>;

  // @ts-expect-error A radio needs a value.
  <Radio label="A" />;
  // @ts-expect-error The group owns the name.
  <Radio value="a" label="A" name="other" />;
  // @ts-expect-error The group owns the selection.
  <Radio value="a" label="A" checked />;
  // @ts-expect-error The group owns the initial selection.
  <Radio value="a" label="A" defaultChecked />;
  // @ts-expect-error The group owns the required state.
  <Radio value="a" label="A" required />;
  // @ts-expect-error The group owns the invalid state.
  <Radio value="a" label="A" error />;
  // @ts-expect-error The group exposes the invalid state, which a radio does not support.
  <Radio value="a" label="A" aria-invalid />;
  // @ts-expect-error A group needs a label.
  <RadioGroup>
    <Radio value="a" label="A" />
  </RadioGroup>;
  // @ts-expect-error The legend names the group.
  <RadioGroup label="Delivery" aria-label="Something else">
    <Radio value="a" label="A" />
  </RadioGroup>;
  // @ts-expect-error The role is fixed.
  <RadioGroup label="Delivery" role="group">
    <Radio value="a" label="A" />
  </RadioGroup>;
}

export function FieldControlTests() {
  <FormField label="Message">
    <Textarea size="sm" error rows={4} resize="none" autoGrow readOnly />
  </FormField>;
  <FormField label="Country">
    <Select size="lg" error placeholder="Choose" defaultValue={1} onChange={(event) => event.target.value}>
      <option value={1}>One</option>
    </Select>
  </FormField>;

  // @ts-expect-error Horizontal resizing breaks the layout around the field.
  <Textarea resize="horizontal" />;
  // @ts-expect-error A React textarea takes its text from `value` or `defaultValue`.
  <Textarea>Text</Textarea>;
  // @ts-expect-error Select holds one value.
  <Select multiple />;
  // @ts-expect-error `size` is the visual size.
  <Select size={4} />;
  // @ts-expect-error Select holds one value.
  <Select value={['a', 'b']} />;
}

export function FormControlRefTests() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  <Textarea ref={textareaRef} />;
  <Select ref={selectRef} />;
  <Checkbox ref={inputRef} label="A" />;
  <Switch ref={inputRef} label="A" />;
  <RadioGroup ref={fieldsetRef} label="A">
    <Radio ref={inputRef} value="a" label="A" />
  </RadioGroup>;

  // @ts-expect-error Textarea renders a textarea.
  <Textarea ref={inputRef} />;
  // @ts-expect-error The ref of Select is the native select, not its wrapper.
  <Select ref={fieldsetRef} />;
  // @ts-expect-error The ref of Checkbox is the native input, not its wrapper.
  <Checkbox ref={fieldsetRef} label="A" />;
  // @ts-expect-error The ref of RadioGroup is the fieldset.
  <RadioGroup ref={inputRef} label="A">
    <Radio value="a" label="A" />
  </RadioGroup>;
}
