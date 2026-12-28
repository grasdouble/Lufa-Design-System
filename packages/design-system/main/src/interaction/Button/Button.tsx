'use client';

import type { AriaRole, ElementType, MouseEvent } from 'react';
import { forwardRef } from 'react';
import type { IconSource } from '@content/Icon';
import { SourceIcon } from '@content/Icon/SourceIcon';
import { clsx } from 'clsx';

import type { ComponentSize } from '../../utils/component-values';
import type { PolymorphicProps, PolymorphicPropsWithRef } from '../../utils/polymorphic';
import { SpinnerGlyph } from '../../feedback/Spinner/SpinnerGlyph';
import { CONTROL_ICON_SIZE } from '../../utils/component-values';
import styles from './Button.module.css';

/**
 * Button Component - Interactive Action Element
 *
 * A versatile button component with multiple appearances, variants, sizes, and states.
 * Supports polymorphic rendering for both button and link elements.
 *
 * Features:
 * - Three appearances (solid, outline, ghost)
 * - Seven variants (primary, secondary, success, danger, warning, info, neutral)
 * - Three sizes (sm, md, lg) with semantic token-based dimensions
 * - Icon support (left, right, or icon-only)
 * - Loading state with spinner animation
 * - Disabled state with proper accessibility
 * - Full width option
 * - Polymorphic rendering (button or anchor element)
 * - WCAG 2.1 AA compliant
 * - Token-based design (component layer tokens)
 *
 * @example
 * ```tsx
 * // Basic button
 * <Button appearance="solid" variant="primary" size="md">Click me</Button>
 *
 * // Outline button
 * <Button appearance="outline" variant="secondary">Outline</Button>
 *
 * // Button with icon
 * <Button appearance="solid" variant="success" iconLeft="check">Save</Button>
 *
 * // Loading state
 * <Button appearance="solid" variant="primary" loading>Saving...</Button>
 *
 * // As a link
 * <Button as="a" href="/home" appearance="ghost" variant="neutral">Home</Button>
 *
 * // Icon-only button
 * <Button appearance="ghost" variant="primary" iconLeft="search" aria-label="Search" />
 * ```
 */

// ============================================
// TYPES
// ============================================

/**
 * Button type values - visual style approach
 */
export type ButtonAppearance = 'solid' | 'outline' | 'ghost';

/** Native HTML button type values. */
export type ButtonNativeType = 'button' | 'submit' | 'reset';

/**
 * Button variant values - semantic color intention
 */
type VariantValue = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';

/**
 * Button size values
 */
type RadiusValue = 'none' | 'sm' | 'base' | 'md' | 'full';

/**
 * Button component props
 *
 * Generic type T allows proper typing when using `as` prop
 */
type ButtonOwnProps = {
  /**
   * Visual style.
   * @default 'solid'
   */
  appearance?: ButtonAppearance;

  /**
   * Native HTML button type.
   *
   * Legacy visual values (`solid`, `outline`, `ghost`) remain accepted during
   * migration and are interpreted as `appearance`. A custom `as` component
   * receives the native type only when it is passed explicitly.
   * @default 'button' for the native button element
   */
  type?: ButtonNativeType | ButtonAppearance;

  /**
   * Semantic color variant
   * @default 'primary'
   */
  variant?: VariantValue;

  /**
   * Size variant
   * @default 'md'
   */
  size?: ComponentSize;

  /**
   * Border radius variant
   * @default 'base' (inherited from base class)
   */
  radius?: RadiusValue;

  /**
   * Icon to display on the left side: a name, or an SVG element such as `<Rocket />`
   * @default undefined
   */
  iconLeft?: IconSource;

  /**
   * Icon to display on the right side: a name, or an SVG element such as `<Rocket />`
   * @default undefined
   */
  iconRight?: IconSource;

  /**
   * Loading state - shows spinner and disables interaction
   * @default false
   */
  loading?: boolean;

  /**
   * Disabled state - prevents interaction
   * @default false
   */
  disabled?: boolean;

  /**
   * Full width button (stretches to 100% of container)
   * @default false
   */
  fullWidth?: boolean;

  /**
   * Button content (text or other React nodes)
   * Optional for icon-only buttons
   */
  children?: React.ReactNode;

  /**
   * Additional CSS classes
   * @default undefined
   */
  className?: string;
};

/**
 * Combined props type including element-specific props
 */
export type ButtonProps<T extends ElementType = 'button'> = PolymorphicProps<T, ButtonOwnProps>;

// ============================================
// HELPERS
// ============================================

const isButtonAppearance = (value: unknown): value is ButtonAppearance =>
  value === 'solid' || value === 'outline' || value === 'ghost';

const isButtonNativeType = (value: unknown): value is ButtonNativeType =>
  value === 'button' || value === 'submit' || value === 'reset';

const preventActivation = (event: MouseEvent) => event.preventDefault();

/** Props that make an element without a native disabled state inert. */
const getDisabledGuard = (component: ElementType, role: AriaRole | undefined) => ({
  'aria-disabled': true,
  onClick: preventActivation,
  onAuxClick: preventActivation,
  // A consumer capture handler could stop the event before it reaches the guard above
  onClickCapture: undefined,
  ...(component === 'a' ? { href: undefined, role: role ?? 'link' } : { tabIndex: -1 }),
  ...(typeof component !== 'string' && { disabled: true }),
});

// ============================================
// COMPONENT
// ============================================

/**
 * Button component with ref forwarding.
 *
 * Accessibility contract: the default render is a native `<button>` with
 * `type="button"` to avoid accidental form submission. Icon-only buttons must
 * provide an accessible name. Loading and disabled states expose native and
 * ARIA state while preventing activation. With reduced motion, transitions and the
 * loading animation stop; the still spinner and `aria-busy` keep loading perceivable.
 * In forced colors the solid appearance loses its fill and is drawn with an outlined edge,
 * which the focus ring replaces on keyboard focus.
 *
 * Other elements have no native disabled state, so while disabled or loading they
 * expose `aria-disabled` and ignore pointer, keyboard, and programmatic activation.
 * `as="a"` also loses its `href`, which removes it from the tab order, and keeps
 * `role="link"`. Custom components receive `disabled` and `tabIndex={-1}`; they must
 * forward these props and the event handlers to their interactive element and respect
 * `event.defaultPrevented`.
 */
const ButtonImpl = <T extends ElementType = 'button'>(
  {
    as,
    appearance: appearanceProp,
    type,
    variant = 'primary',
    size = 'md',
    radius,
    iconLeft,
    iconRight,
    loading = false,
    disabled = false,
    fullWidth = false,
    children,
    className,
    ...htmlProps
  }: ButtonProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  // Determine the element to render
  const Component = as ?? 'button';
  const legacyAppearance = isButtonAppearance(type) ? type : undefined;
  const appearance = appearanceProp ?? legacyAppearance ?? 'solid';
  const nativeType = isButtonNativeType(type) ? type : undefined;

  // Compute final disabled state (disabled or loading)
  const isDisabled = disabled || loading;

  // Build className from utility props
  const buttonClassName = clsx(
    // Base button class
    styles.button,

    // Appearance utilities
    styles[`type-${appearance}`],

    // Variant utilities
    variant && styles[`variant-${variant}`],

    // Size utilities
    size && styles[`size-${size}`],

    // Radius utilities (optional override)
    radius && styles[`radius-${radius}`],

    // Full width
    fullWidth && styles.fullWidth,

    // States
    isDisabled && styles.disabled,
    loading && styles.loading,

    // Custom className
    className
  );

  const isNativeButton = Component === 'button';

  // Determine proper button attributes based on element type
  let elementSpecificProps = {};
  if (isNativeButton) {
    elementSpecificProps = { type: nativeType ?? 'button', disabled: isDisabled };
  } else if (typeof Component !== 'string' && nativeType) {
    elementSpecificProps = { type: nativeType };
  }

  // Applied after consumer props, so nothing passed by the consumer can re-enable the element
  const disabledGuard = isDisabled && !isNativeButton ? getDisabledGuard(Component, htmlProps.role) : undefined;

  // Accessibility attributes
  const ariaProps = {
    'aria-disabled': isDisabled ? true : undefined,
    'aria-busy': loading ? true : undefined,
  };

  // Determine if this is an icon-only button (no text children)
  const isIconOnly = !children && (iconLeft ?? iconRight);

  return (
    <Component
      ref={ref as React.Ref<never>}
      className={buttonClassName}
      {...elementSpecificProps}
      {...ariaProps}
      {...htmlProps}
      {...disabledGuard}
    >
      {/* Loading spinner (replaces left icon) */}
      {loading && <SpinnerGlyph size={CONTROL_ICON_SIZE[size]} />}

      {/* Left icon (only if not loading) */}
      {!loading && iconLeft && <SourceIcon source={iconLeft} size={CONTROL_ICON_SIZE[size]} />}

      {/* Button text content */}
      {children && <span>{children}</span>}

      {/* Right icon */}
      {iconRight && <SourceIcon source={iconRight} size={CONTROL_ICON_SIZE[size]} />}

      {/* Screen reader text for icon-only buttons in loading state */}
      {isIconOnly && loading && <span className={styles['visually-hidden']}>Loading</span>}
    </Component>
  );
};

// Forward ref with generic type support
export const Button = forwardRef(ButtonImpl) as (<T extends ElementType = 'button'>(
  props: PolymorphicPropsWithRef<T, ButtonOwnProps>
) => React.ReactElement) & { displayName?: string };
Button.displayName = 'Button';
