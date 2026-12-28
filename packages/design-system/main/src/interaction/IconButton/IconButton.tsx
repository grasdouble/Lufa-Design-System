import type { ElementType, ReactElement } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { IconSource } from '../../content/Icon';
import type { ComponentSize } from '../../utils/component-values';
import type { PolymorphicProps, PolymorphicPropsWithRef } from '../../utils/polymorphic';
import type { ButtonAppearance, ButtonNativeType, ButtonProps } from '../Button';
import { Tooltip } from '../../overlay/Tooltip';
import { Button } from '../Button';
import styles from './IconButton.module.css';

type IconButtonOwnProps = {
  /** Icon shown in the button: a name, or an SVG element such as `<Rocket />`. It is decorative: `label` gives its meaning. */
  icon: IconSource;

  /** Accessible name. Describe the action and its target, e.g. "Delete invoice 42". */
  label: string;

  /**
   * Visual style.
   * @default 'ghost'
   */
  appearance?: ButtonAppearance;

  /**
   * Semantic color variant.
   * @default 'neutral'
   */
  variant?: ButtonProps['variant'];

  /**
   * Visual size: the side of the square, equal to the height of a `Button` of the same size.
   * @default 'md'
   */
  size?: ComponentSize;

  /** Border radius, as on `Button`. */
  radius?: ButtonProps['radius'];

  /**
   * Replaces the icon with a spinner and prevents activation.
   * @default false
   */
  loading?: boolean;

  /**
   * Prevents activation.
   * @default false
   */
  disabled?: boolean;

  /**
   * Native HTML button type.
   * @default 'button' for the native button element
   */
  type?: ButtonNativeType;

  /**
   * Shows the label in a `Tooltip`, on hover and on keyboard focus.
   * @default false
   */
  tooltip?: boolean;

  /** Additional CSS classes. */
  className?: string;

  /** Not available: the button shows one icon. Use `Button` for a visible text. */
  children?: never;

  /** Not available: use `icon`. */
  iconLeft?: never;

  /** Not available: use `icon`. */
  iconRight?: never;

  /** Not available: the button is square. */
  fullWidth?: never;

  /** Not available: `label` is the accessible name. */
  'aria-label'?: never;

  /** Not available: `label` is the accessible name. */
  'aria-labelledby'?: never;
};

/** Props for the `IconButton` component, including those of the element selected through `as`. */
export type IconButtonProps<T extends ElementType = 'button'> = PolymorphicProps<T, IconButtonOwnProps>;

/**
 * Square button that shows one icon, built on `Button`.
 *
 * Accessibility contract: a native button, or the element of `as`, named by the required `label`
 * through `aria-label`. The icon is hidden from assistive technology. The keyboard interactions, the
 * focus ring, and the disabled and loading states are those of `Button`; the name stays the same
 * while loading, which sets `aria-busy`. The target is at least 32px wide and high. The label is
 * not visible, so the icon must be understandable by itself. `tooltip` shows the label for a pointer
 * and for the keyboard, but not on touch; Escape closes it.
 *
 * @example
 * ```tsx
 * <IconButton icon="trash" label="Delete invoice 42" variant="danger" tooltip />
 *
 * <IconButton as="a" href="/settings" icon="settings" label="Settings" />
 * ```
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    { icon, label, appearance = 'ghost', variant = 'neutral', size = 'md', tooltip = false, className, ...props },
    ref
  ) => {
    const button = (
      <Button
        {...props}
        ref={ref}
        appearance={appearance}
        variant={variant}
        size={size}
        iconLeft={icon}
        aria-label={label}
        className={clsx(styles.iconbutton, styles[`size-${size}`], className)}
      />
    );
    if (!tooltip) return button;
    return (
      <Tooltip trigger={button} purpose="label">
        {label}
      </Tooltip>
    );
  }
  // `as` and the props that depend on it go to Button unchanged
) as (<T extends ElementType = 'button'>(props: PolymorphicPropsWithRef<T, IconButtonOwnProps>) => ReactElement) & {
  displayName?: string;
};
IconButton.displayName = 'IconButton';
