'use client';

import type { ReactNode } from 'react';
import { forwardRef, useImperativeHandle, useLayoutEffect, useReducer, useRef } from 'react';
import { clsx } from 'clsx';

import type { ComponentSize } from '../../utils/component-values';
import type { ChoiceNameProps, NativeChoiceProps } from '../ChoiceControl';
import { Icon } from '../../content/Icon';
import { ChoiceControl } from '../ChoiceControl';
import choiceStyles from '../ChoiceControl/ChoiceControl.module.css';

/** Props for the `Checkbox` component. */
export type CheckboxProps = ChoiceNameProps & {
  /**
   * Visual size of the box and its label.
   * @default 'md'
   */
  size?: ComponentSize;

  /**
   * Error state. Sets `aria-invalid`; pair it with a message.
   * @default false
   */
  error?: boolean;

  /** Supporting text below the label, linked as the accessible description. */
  description?: ReactNode;

  /** Validation message, linked as the accessible description. Its presence implies `error`. */
  errorMessage?: ReactNode;

  /**
   * Mixed state, for a checkbox that sums up others. Controlled, like `checked`: a click does not
   * end it unless the parent changes the prop. Leave it undefined to let the browser manage it.
   */
  indeterminate?: boolean;
} & NativeChoiceProps;

/**
 * Checkbox with its label, built on the native `input type="checkbox"`.
 *
 * `className`, `style`, `dir`, and `hidden` apply to the wrapper. The ref and every other prop,
 * including `onChange` with its native event, go to the native input.
 *
 * Accessibility contract: the native input supplies the role and the checked and mixed states.
 * Keyboard: Space toggles it. `label`, `aria-label`, or `aria-labelledby` names it, and the types
 * require one of them. The description and error are its accessible description. It needs
 * no `FormField`; inside one, the field label and its own label name it together, so do not repeat
 * the same text. An invalid box has a thicker border, so color is not the only cue.
 *
 * @example
 * ```tsx
 * <Checkbox label="Remember me" />
 *
 * <Checkbox label="I accept the terms" name="terms" required errorMessage={error} />
 *
 * <Checkbox label="Select all" checked={all} indeterminate={some && !all} onChange={toggleAll} />
 * ```
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({ indeterminate, onChange, ...props }, ref) => {
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);
  const [, restoreMixedState] = useReducer((count: number) => count + 1, 0);

  // On every render: the browser ends the mixed state by itself on a click, without a prop change.
  useLayoutEffect(() => {
    if (indeterminate !== undefined) inputRef.current!.indeterminate = indeterminate;
  });

  return (
    <ChoiceControl
      ref={inputRef}
      {...props}
      kind="checkbox"
      onChange={(event) => {
        onChange?.(event);
        if (indeterminate) restoreMixedState();
      }}
      marks={
        <>
          <Icon name="check" className={clsx(choiceStyles.mark, choiceStyles['mark-checked'])} />
          <Icon name="minus" className={clsx(choiceStyles.mark, choiceStyles['mark-mixed'])} />
        </>
      }
    />
  );
});
Checkbox.displayName = 'Checkbox';
