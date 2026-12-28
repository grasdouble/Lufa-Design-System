'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import { useFormFieldControl } from '../FormField/useFormFieldControl';
import styles from './Input.module.css';

/**
 * Input Component - Text Input Field
 *
 * A versatile text input component with support for different states (focus, error, disabled).
 *
 * @example
 * ```tsx
 * // Basic input
 * <Input placeholder="Enter your name" />
 *
 * // Input with error
 * <Input error placeholder="Invalid email" />
 *
 * // Disabled input
 * <Input disabled value="Cannot change this" />
 * ```
 */

export type InputProps = {
  /** Visual size, using component padding, minimum height, and font-size tokens.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * Error state
   * @default false
   */
  error?: boolean;

  /**
   * Full width input
   * @default false
   */
  fullWidth?: boolean;

  /**
   * Additional CSS classes
   */
  className?: string;
} & Omit<ComponentPropsWithoutRef<'input'>, 'size'>; // Omit size to avoid conflict with potential size prop

/**
 * Renders a native text input and forwards its ref.
 *
 * Accessibility contract: consumers must provide a visible label or `aria-label`.
 * `error` sets `aria-invalid`; native `aria-describedby` is supported directly.
 * Inside `FormField`, label, description, error, required, and invalid state are
 * connected automatically, and the label follows an `id` set on the input.
 * An input disabled by an ancestor `fieldset` looks the same as one disabled directly.
 * A read-only input stays focusable and has a dashed border; an invalid one has a second
 * inner line, so color is never the only cue.
 * Keyboard input and Tab navigation follow native input behavior. Themes must
 * retain a visible keyboard focus outline or shadow in both valid and invalid states.
 */
const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      error = false,
      size = 'md',
      fullWidth,
      id,
      required,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref
  ) => {
    const { controlProps, invalid } = useFormFieldControl({
      id,
      required,
      invalid: error,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
    });

    return (
      <input
        ref={ref}
        {...controlProps}
        className={clsx(
          styles.input,
          styles[`size-${size}`],
          invalid && styles.error,
          fullWidth && styles.fullWidth,
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';

export { Input };
