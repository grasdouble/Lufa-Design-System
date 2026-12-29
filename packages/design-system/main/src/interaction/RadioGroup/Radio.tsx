'use client';

import type { ReactNode } from 'react';
import { forwardRef, useContext } from 'react';

import type { ComponentSize } from '../../utils/component-values';
import type { ChoiceNameProps, NativeChoiceProps } from '../ChoiceControl';
import { ChoiceControl } from '../ChoiceControl';
import { RadioGroupContext } from './RadioGroupContext';

/** Props for the `Radio` component. */
export type RadioProps = ChoiceNameProps & {
  /** Value of the group when this radio is selected. Unique in the group. */
  value: string;

  /** Visual size of the circle and its label. Defaults to the size of the group. */
  size?: ComponentSize;

  /** Supporting text below the label, linked as the accessible description. */
  description?: ReactNode;

  /** Not available: the group exposes the invalid state. */
  'aria-invalid'?: never;
} & Omit<
    NativeChoiceProps,
    'value' | 'defaultValue' | 'name' | 'checked' | 'defaultChecked' | 'required' | 'aria-invalid'
  >;

/**
 * One option of a `RadioGroup`, built on the native `input type="radio"`.
 *
 * The group owns the name, the selection, and the required and invalid states, so a `Radio`
 * outside a `RadioGroup` throws an error. `className`, `style`, `dir`, and `hidden` apply to
 * the wrapper; the ref and every other prop go to the native input.
 *
 * Accessibility contract: the native input supplies the role and the checked state. Keyboard:
 * the group is one tab stop, and the arrow keys move and select. `label`, `aria-label`, or
 * `aria-labelledby` names the radio, and the types require one of them. The description is its
 * accessible description.
 *
 * @example
 * ```tsx
 * <RadioGroup label="Delivery" defaultValue="standard">
 *   <Radio value="standard" label="Standard" description="3 to 5 days" />
 *   <Radio value="express" label="Express" />
 * </RadioGroup>
 * ```
 */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(({ value, size, onChange, ...props }, ref) => {
  const group = useContext(RadioGroupContext);
  if (!group) throw new Error('Radio must be used inside a RadioGroup, which gives it a name and a selection.');

  const selection =
    group.value === undefined ? { defaultChecked: value === group.defaultValue } : { checked: value === group.value };

  return (
    <ChoiceControl
      ref={ref}
      {...props}
      {...selection}
      kind="radio"
      name={group.name}
      value={value}
      size={size ?? group.size}
      error={group.invalid}
      required={group.required}
      onChange={(event) => {
        onChange?.(event);
        group.onValueChange?.(value);
      }}
    />
  );
});
Radio.displayName = 'Radio';
