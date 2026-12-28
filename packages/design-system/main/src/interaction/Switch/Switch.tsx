import type { ReactNode } from 'react';
import { forwardRef } from 'react';

import type { ComponentSize } from '../../utils/component-values';
import type { ChoiceNameProps, NativeChoiceProps } from '../ChoiceControl';
import { ChoiceControl } from '../ChoiceControl';

/** Props for the `Switch` component. */
export type SwitchProps = ChoiceNameProps & {
  /**
   * Visual size of the track and its label.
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
} & NativeChoiceProps;

/**
 * On/off setting that applies at once, built on the native `input type="checkbox"`.
 *
 * `className`, `style`, `dir`, and `hidden` apply to the wrapper. The ref and every other prop,
 * including `onChange` with its native event, go to the native input.
 *
 * Accessibility contract: the native checkbox has `role="switch"` and supplies the checked
 * state. Keyboard: Space toggles it. `label`, `aria-label`, or `aria-labelledby` names it, and the
 * types require one of them; keep the same name in both states. The description and error are its
 * accessible description. The thumb position shows the state without color, and moves at once with
 * reduced motion. Inside a `FormField`, the field label and its own label name it together.
 *
 * @example
 * ```tsx
 * <Switch label="Dark mode" checked={dark} onChange={(event) => setDark(event.target.checked)} />
 *
 * <Switch label="Email alerts" description="At most one a day." name="alerts" defaultChecked />
 * ```
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>((props, ref) => (
  <ChoiceControl ref={ref} {...props} kind="switch" />
));
Switch.displayName = 'Switch';
