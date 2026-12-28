'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef, useEffect, useState } from 'react';
import { clsx } from 'clsx';

import type { IconSize } from '../../utils/component-values';
import { VisuallyHidden } from '../../utility/VisuallyHidden';
import styles from './Spinner.module.css';
import { SpinnerGlyph } from './SpinnerGlyph';

/** What a spinner exposes: a label, or nothing next to a visible text. */
type SpinnerLabelProps =
  | {
      /** What is loading, for assistive technology. It is not visible. */
      label: string;
      /** Not available with `label`. */
      decorative?: never;
    }
  | {
      /** Not available with `decorative`. */
      label?: never;
      /** Exposes nothing to assistive technology. For a spinner next to a visible text. */
      decorative: true;
    };

/** Props for the `Spinner` component. */
export type SpinnerProps = {
  /**
   * Visual size, as on `Icon`.
   * @default 'md'
   */
  size?: IconSize;
} & SpinnerLabelProps &
  Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'role'>;

/**
 * Loading indicator without a known progress, in the color of the text around it.
 *
 * Accessibility contract: the root has `role="status"` and contains `label` as hidden text, which is
 * added after the region is mounted and is therefore absent from server markup. With `decorative`,
 * it has no role and no text, so the loading state must be written next to it. The icon is hidden
 * from assistive technology. Spinner has no keyboard behavior and never moves focus; set
 * `aria-busy` on the region being loaded. With reduced motion the icon does not turn, so
 * prefer a visible text next to it.
 *
 * @example
 * ```tsx
 * <Spinner label="Loading results" />
 *
 * <p>
 *   <Spinner decorative size="sm" /> Loading results…
 * </p>
 * ```
 */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(
  ({ size = 'md', label, decorative, className, ...props }, ref) => {
    const [status, setStatus] = useState<string>();
    // A live region reports changes of its content, so the label is not part of the first render.
    useEffect(() => setStatus(label), [label]);

    return (
      <span ref={ref} {...props} role={decorative ? undefined : 'status'} className={clsx(styles.spinner, className)}>
        <SpinnerGlyph size={size} />
        {status && <VisuallyHidden>{status}</VisuallyHidden>}
      </span>
    );
  }
);
Spinner.displayName = 'Spinner';
