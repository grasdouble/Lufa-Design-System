'use client';

import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { ComponentSize } from '../../utils/component-values';
import { useFormFieldControl } from '../FormField/useFormFieldControl';
import styles from './Textarea.module.css';

/** Props for the `Textarea` component. */
export type TextareaProps = {
  /**
   * Visual size, as on `Input`.
   * @default 'md'
   */
  size?: ComponentSize;

  /**
   * Error state. Sets `aria-invalid`; pair it with a message.
   * @default false
   */
  error?: boolean;

  /**
   * Visible lines of text. With `autoGrow`, the minimum number of lines.
   * @default 3
   */
  rows?: number;

  /**
   * Whether the user can change the height.
   * @default 'vertical', or 'none' with `autoGrow`
   */
  resize?: 'vertical' | 'none';

  /**
   * Grows with its content. Browsers without `field-sizing` keep the height of `rows` and scroll.
   * @default false
   */
  autoGrow?: boolean;
} & Omit<ComponentPropsWithoutRef<'textarea'>, 'children' | 'rows'>;

/**
 * Multi-line text field built on the native `textarea`.
 *
 * Accessibility contract: the native element supplies the role and keyboard editing, and Tab
 * leaves the field. Consumers must provide a label with `FormField`, `Label`, or `aria-label`.
 * `error` sets `aria-invalid`; pair it with a message, which `FormField` links as the
 * description. A read-only textarea stays focusable and has a dashed border; an invalid one has
 * a second inner line, so color is never the only cue.
 *
 * @example
 * ```tsx
 * <FormField label="Message" required>
 *   <Textarea />
 * </FormField>
 *
 * <FormField label="Bio" description="Shown on your profile.">
 *   <Textarea autoGrow rows={2} />
 * </FormField>
 * ```
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      size = 'md',
      error = false,
      rows = 3,
      autoGrow = false,
      resize = autoGrow ? 'none' : 'vertical',
      id,
      required,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      style,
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
      <textarea
        ref={ref}
        {...props}
        {...controlProps}
        rows={rows}
        className={clsx(
          styles.textarea,
          styles[`size-${size}`],
          styles[`resize-${resize}`],
          autoGrow && styles.autoGrow,
          invalid && styles.error,
          className
        )}
        style={autoGrow ? ({ '--textarea-rows': rows, ...style } as CSSProperties) : style}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
