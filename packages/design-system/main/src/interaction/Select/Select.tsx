'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { ComponentSize } from '../../utils/component-values';
import { Icon } from '../../content/Icon';
import { CONTROL_ICON_SIZE } from '../../utils/component-values';
import { useFormFieldControl } from '../FormField/useFormFieldControl';
import styles from './Select.module.css';

/** Props for the `Select` component. */
export type SelectProps = {
  /**
   * Visual size, as on `Input`. Replaces the native `size` attribute.
   * @default 'md'
   */
  size?: ComponentSize;

  /**
   * Error state. Sets `aria-invalid`; pair it with a message.
   * @default false
   */
  error?: boolean;

  /**
   * Text of a first option with an empty value. It is selected until the user chooses, and
   * `required` rejects it. It does not replace a label.
   */
  placeholder?: string;

  /** Selected value, for a controlled select. An empty string selects the placeholder. */
  value?: string | number;

  /** Value selected at first, and after a form reset. */
  defaultValue?: string | number;
} & Omit<ComponentPropsWithoutRef<'select'>, 'size' | 'multiple' | 'value' | 'defaultValue'>;

/**
 * Single-choice list built on the native `select`, with native `option` and `optgroup` children.
 *
 * `className`, `style`, `dir`, and `hidden` apply to the wrapper that holds the chevron. The ref
 * and every other prop go to the native select.
 *
 * Accessibility contract: the native element supplies the role, the keyboard interactions, and
 * the list. Consumers must provide a label with `FormField`, `Label`, or `aria-label`; the
 * placeholder is an option, not a label. `error` sets `aria-invalid`; pair it with a message,
 * which `FormField` links as the description. An invalid select has a second inner line, so
 * color is not the only cue. The chevron is hidden from assistive technology.
 *
 * @example
 * ```tsx
 * <FormField label="Country" required>
 *   <Select name="country" placeholder="Choose a country">
 *     <option value="fr">France</option>
 *     <option value="de">Germany</option>
 *   </Select>
 * </FormField>
 * ```
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      size = 'md',
      error = false,
      placeholder,
      id,
      required,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      style,
      dir,
      hidden,
      children,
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
      <span className={clsx(styles.root, className)} style={style} dir={dir} hidden={hidden}>
        <select
          ref={ref}
          {...props}
          {...controlProps}
          className={clsx(styles.select, styles[`size-${size}`], invalid && styles.error)}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {children}
        </select>
        <Icon
          name="chevron-down"
          size={CONTROL_ICON_SIZE[size]}
          className={clsx(styles.chevron, styles[`chevron-${size}`])}
        />
      </span>
    );
  }
);
Select.displayName = 'Select';
