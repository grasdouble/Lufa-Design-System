'use client';

/**
 * Internal base of `Checkbox`, `Radio`, and `Switch`. Not exported from the package.
 *
 * The three are the same native control with the same name, description, error, target size,
 * and states; only the drawn box differs. They share this component and one stylesheet instead of
 * keeping three copies in step, so their own folders hold no CSS file.
 */
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef, useId } from 'react';
import { clsx } from 'clsx';

import type { ComponentSize } from '../../utils/component-values';
import fieldStyles from '../FormField/FormField.module.css';
import { useFormFieldControl } from '../FormField/useFormFieldControl';
import styles from './ChoiceControl.module.css';

/** A label that renders something: `null`, `undefined`, and booleans would leave the control unnamed. */
export type VisibleLabel = Exclude<ReactNode, null | undefined | boolean>;

/** The accessible name of a choice: exactly one of `label`, `aria-label`, or `aria-labelledby`. */
export type ChoiceNameProps =
  | {
      /** Visible text next to the control. It names the control, and a click on it activates the control. */
      label: VisibleLabel;
      /** Not available with `label`: it would replace the visible text for assistive technology. */
      'aria-label'?: never;
      /** Not available with `label`: it would replace the visible text for assistive technology. */
      'aria-labelledby'?: never;
    }
  | {
      /** Not available with `aria-label`. */
      label?: never;
      /** Name of a control without visible text of its own, such as a table row selector. */
      'aria-label': string;
      /** Not available with `aria-label`. */
      'aria-labelledby'?: never;
    }
  | {
      /** Not available with `aria-labelledby`. */
      label?: never;
      /** Not available with `aria-labelledby`. */
      'aria-label'?: never;
      /** ID of the visible element that names the control. */
      'aria-labelledby': string;
    };

/**
 * Native input props of a choice, without the ones the component sets.
 * HTML ignores `readonly` on these inputs, and the browser exposes their checked state.
 */
export type NativeChoiceProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'type' | 'role' | 'size' | 'readOnly' | 'children' | 'aria-label' | 'aria-labelledby' | 'aria-checked'
> & {
  // Declared, because TypeScript accepts any undeclared attribute with a hyphen in JSX.
  /** Not available: the browser exposes the native checked state. */
  'aria-checked'?: never;
};

/** Props for the internal `ChoiceControl` component. */
export type ChoiceControlProps = ChoiceNameProps & {
  /** Drawn box, native type, and role. */
  kind: 'checkbox' | 'radio' | 'switch';
  /** Visual size. */
  size?: ComponentSize;
  /** Error state. */
  error?: boolean;
  /** Supporting text, linked as the accessible description. */
  description?: ReactNode;
  /** Validation message, linked as the accessible description. Its presence implies `error`. */
  errorMessage?: ReactNode;
  /** Icons drawn in the box. The stylesheet shows the one that matches the state. */
  marks?: ReactNode;
} & NativeChoiceProps;

/**
 * Native checkbox or radio with a drawn box, a label, and feedback.
 *
 * Accessibility contract: the native input supplies the role, the checked state, and the keyboard
 * interactions; `kind="switch"` adds `role="switch"`. The input is transparent, not hidden: it fills
 * a target of at least 24px over the box, which is hidden from assistive technology. The label
 * names the input, and the description and error are its accessible description. A radio
 * exposes neither the invalid nor the required marker: both belong to its group.
 */
export const ChoiceControl = forwardRef<HTMLInputElement, ChoiceControlProps>(
  (
    {
      kind,
      size = 'md',
      error = false,
      label,
      description,
      errorMessage,
      marks,
      id,
      required,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      style,
      dir,
      hidden,
      ...props
    },
    ref
  ) => {
    const ownId = `lufa-choice-${useId()}`;
    // Not derived from the input id: a surrounding FormField already derives its own ids from it.
    const descriptionId = description ? `${ownId}-description` : undefined;
    const errorId = errorMessage ? `${ownId}-error` : undefined;

    const { controlProps, invalid } = useFormFieldControl({
      id,
      required,
      invalid: error || Boolean(errorMessage),
      'aria-describedby': [descriptionId, errorId, ariaDescribedBy].filter(Boolean).join(' '),
      'aria-invalid': ariaInvalid,
    });
    const inputId = controlProps.id ?? ownId;
    const isRadio = kind === 'radio';
    const hasText = label !== undefined || Boolean(description) || Boolean(errorMessage);

    return (
      <div
        className={clsx(
          styles.root,
          styles[kind],
          styles[`size-${size}`],
          !hasText && styles.bare,
          invalid && styles.invalid,
          className
        )}
        style={style}
        dir={dir}
        hidden={hidden}
      >
        <input
          ref={ref}
          {...props}
          {...controlProps}
          id={inputId}
          type={isRadio ? 'radio' : 'checkbox'}
          role={kind === 'switch' ? 'switch' : undefined}
          aria-invalid={isRadio ? undefined : controlProps['aria-invalid']}
          className={styles.input}
        />
        <span className={styles.box} aria-hidden="true">
          {marks}
        </span>
        {hasText && (
          <div className={styles.text}>
            {label !== undefined && (
              <label htmlFor={inputId} className={styles.label}>
                {label}
                {controlProps.required && !isRadio && <span aria-hidden="true"> *</span>}
              </label>
            )}
            {description && (
              <p id={descriptionId} className={clsx(fieldStyles.description, styles.description, styles.feedback)}>
                {description}
              </p>
            )}
            {errorMessage && (
              <p id={errorId} className={clsx(fieldStyles.error, styles.feedback)}>
                {errorMessage}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
);
ChoiceControl.displayName = 'ChoiceControl';
