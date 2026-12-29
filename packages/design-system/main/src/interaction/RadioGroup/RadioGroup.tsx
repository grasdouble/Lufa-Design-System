'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef, useId, useMemo } from 'react';
import { clsx } from 'clsx';

import type { ComponentSize } from '../../utils/component-values';
import type { VisibleLabel } from '../ChoiceControl';
import fieldStyles from '../FormField/FormField.module.css';
import { FormFieldContext } from '../FormField/FormFieldContext';
import { useFormFieldControl } from '../FormField/useFormFieldControl';
import { Label } from '../Label';
import styles from './RadioGroup.module.css';
import { RadioGroupContext } from './RadioGroupContext';

/** Props for the `RadioGroup` component. */
export type RadioGroupProps = {
  /** Visible question or title of the group. */
  label: VisibleLabel;

  /** Supporting text between the label and the options, linked as the accessible description. */
  description?: ReactNode;

  /** Validation message above the options, linked as the accessible description. Implies `error`. */
  errorMessage?: ReactNode;

  /**
   * Error state. Sets `aria-invalid` on the group; pair it with a message.
   * @default false
   */
  error?: boolean;

  /** Name submitted with the form. Generated when omitted, so that groups stay independent. */
  name?: string;

  /** Selected value, for a controlled group. An empty string selects nothing. */
  value?: string;

  /** Value selected at first, and after a form reset. */
  defaultValue?: string;

  /** Called with the new value when the user selects another radio. */
  onValueChange?: (value: string) => void;

  /**
   * Direction of the options. Horizontal options wrap.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal';

  /**
   * Visual size of the radios.
   * @default 'md'
   */
  size?: ComponentSize;

  /**
   * Disables every radio of the group.
   * @default false
   */
  disabled?: boolean;

  /** Requires a choice before the form can be submitted. */
  required?: boolean;

  /** The `Radio` options. */
  children: ReactNode;

  /** Not available: the legend names the group. */
  'aria-label'?: never;

  /** Not available: the legend names the group. */
  'aria-labelledby'?: never;
} & Omit<ComponentPropsWithoutRef<'fieldset'>, 'defaultValue' | 'role' | 'aria-label' | 'aria-labelledby'>;

/**
 * Question with one answer among several `Radio` options, built on `fieldset` and `legend`.
 *
 * The ref and the native props go to the fieldset; `onChange` receives the native event that
 * bubbles from the radios.
 *
 * Accessibility contract: the fieldset has `role="radiogroup"`, `aria-required`, and
 * `aria-invalid`, and is named by its legend. The description and error are linked to the fieldset
 * through `aria-describedby`, not to each radio.
 * Keyboard: Tab enters the group at the selected radio, and the arrow keys move and select. The
 * error is not a live region: after a failed submission, move focus to the first invalid control.
 * The group carries its own label, so it does not need a `FormField`.
 *
 * @example
 * ```tsx
 * <RadioGroup label="Delivery" name="delivery" defaultValue="standard">
 *   <Radio value="standard" label="Standard" />
 *   <Radio value="express" label="Express" />
 * </RadioGroup>
 *
 * <RadioGroup label="Plan" value={plan} onValueChange={setPlan} required errorMessage={error}>
 *   <Radio value="free" label="Free" />
 *   <Radio value="pro" label="Pro" />
 * </RadioGroup>
 * ```
 */
export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(
  (
    {
      label,
      description,
      errorMessage,
      error = false,
      name,
      value,
      defaultValue,
      onValueChange,
      orientation = 'vertical',
      size = 'md',
      required,
      id,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const ownId = `lufa-radio-group-${useId()}`;
    const labelId = `${ownId}-label`;
    const descriptionId = description ? `${ownId}-description` : undefined;
    const errorId = errorMessage ? `${ownId}-error` : undefined;

    const {
      controlProps: { required: isRequired, ...controlProps },
      invalid,
    } = useFormFieldControl({
      id,
      required,
      invalid: error || Boolean(errorMessage),
      'aria-describedby': [descriptionId, errorId, ariaDescribedBy].filter(Boolean).join(' '),
      'aria-invalid': ariaInvalid,
    });

    const groupName = name ?? ownId;
    const contextValue = useMemo(
      () => ({ name: groupName, value, defaultValue, onValueChange, size, invalid, required: isRequired }),
      [groupName, value, defaultValue, onValueChange, size, invalid, isRequired]
    );

    return (
      <fieldset
        ref={ref}
        {...props}
        {...controlProps}
        role="radiogroup"
        aria-labelledby={labelId}
        aria-required={isRequired}
        className={clsx(styles.group, className)}
      >
        <Label as="legend" id={labelId} className={styles.legend}>
          {label}
          {isRequired && <span aria-hidden="true"> *</span>}
        </Label>
        {description && (
          <p id={descriptionId} className={clsx(fieldStyles.description, styles.feedback)}>
            {description}
          </p>
        )}
        {errorMessage && (
          <p id={errorId} className={clsx(fieldStyles.error, styles.feedback)}>
            {errorMessage}
          </p>
        )}
        <div className={clsx(styles.options, styles[`orientation-${orientation}`])}>
          {/* A surrounding FormField describes the group. Its id must not reach every radio. */}
          <FormFieldContext.Provider value={null}>
            <RadioGroupContext.Provider value={contextValue}>{children}</RadioGroupContext.Provider>
          </FormFieldContext.Provider>
        </div>
      </fieldset>
    );
  }
);
RadioGroup.displayName = 'RadioGroup';
