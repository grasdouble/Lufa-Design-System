import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { WithElementRef } from '../../utils/polymorphic';
import styles from './Text.module.css';

/**
 * Text Component - Typography Primitive
 *
 * A flexible, polymorphic typography component that provides consistent text styling
 * across the Lufa Design System v2.
 *
 * Features:
 * - Typography scale (h1-h6, body variants, caption, label)
 * - Semantic color values (primary, secondary, success, error, etc.)
 * - Font family from theme tokens, selected by typography variant
 * - Font weight control (normal, medium, semibold, bold)
 * - Text alignment (start, left, center, right, justify)
 * - Text transformation (none, uppercase, lowercase, capitalize)
 * - Polymorphic `as` prop for semantic HTML elements
 * - Performance-optimized (CSS classes, not inline styles)
 * - Token-based design (semantic layer tokens)
 *
 * @example
 * ```tsx
 * // Heading
 * <Text variant="h1" weight="bold">
 *   Page Title
 * </Text>
 *
 * // Body text with color
 * <Text variant="body" color="secondary">
 *   This is a paragraph of body text.
 * </Text>
 *
 * // Label with uppercase
 * <Text variant="label" transform="uppercase" weight="semibold">
 *   Section Label
 * </Text>
 *
 * // Custom element with alignment
 * <Text as="span" variant="caption" align="center" color="secondary">
 *   Footer caption
 * </Text>
 * ```
 */

// ============================================
// TYPES
// ============================================

/**
 * Typography variant values (semantic scale)
 * Maps to: --lufa-semantic-typography-{variant}
 */
type VariantValue =
  'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body-large' | 'body' | 'body-small' | 'caption' | 'label';

/**
 * Text color values based on semantic tokens
 * Maps to: --lufa-semantic-ui-text-{color}
 */
type ColorValue = 'primary' | 'secondary' | 'tertiary' | 'success' | 'error' | 'warning' | 'info' | 'inverse';

/** Font family values; omission selects heading or body from the variant. */
type FontFamilyValue = 'inherit' | 'body' | 'heading' | 'code';

/**
 * Font weight values
 * Maps to: font-weight CSS property
 */
type WeightValue = 'normal' | 'medium' | 'semibold' | 'bold';

/**
 * Text alignment values. `start` follows the writing direction; `left` and `right` do not.
 * Maps to: text-align CSS property
 */
type AlignValue = 'start' | 'left' | 'center' | 'right' | 'justify';

/**
 * Text transformation values
 * Maps to: text-transform CSS property
 */
type TransformValue = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

/**
 * Text component props
 *
 * Generic type T allows proper typing when using `as` prop
 */
export type TextProps<T extends ElementType = 'p'> = {
  /**
   * HTML element to render
   * @default 'p'
   */
  as?: T;

  /**
   * Typography variant (semantic scale)
   * @default 'body'
   */
  variant?: VariantValue;

  /**
   * Text color (semantic colors)
   * @default 'primary'
   */
  color?: ColorValue;

  /**
   * Font family from theme tokens. Overrides the family selected by variant.
   * Use inherit to follow the surrounding font. Does not change HTML semantics.
   * @default heading for h1-h6 variants, body otherwise
   */
  fontFamily?: FontFamilyValue;

  /**
   * Font weight
   * @default 'normal'
   */
  weight?: WeightValue;

  /**
   * Text alignment. The default follows the writing direction: left in left-to-right
   * content, right in right-to-left content. Use `left` or `right` to fix the side.
   * @default 'start'
   */
  align?: AlignValue;

  /**
   * Text transformation
   * @default 'none'
   */
  transform?: TransformValue;

  /**
   * Additional CSS classes
   * @default undefined
   */
  className?: string;

  /**
   * Children elements
   */
  children?: React.ReactNode;
};

/**
 * Combined props type including element-specific props
 */
type TextComponentProps<T extends ElementType> = TextProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof TextProps<T>>;

// ============================================
// COMPONENT
// ============================================

/**
 * Text component with ref forwarding.
 *
 * Accessibility contract: `as` determines HTML semantics and heading level.
 * `variant` and `fontFamily` only change appearance. Text adds no role or
 * keyboard behavior; consumers supply native semantics and accessible names.
 */
const TextImpl = <T extends ElementType = 'p'>(
  {
    as,
    variant = 'body',
    color = 'primary',
    fontFamily,
    weight = 'normal',
    align = 'start',
    transform = 'none',
    className,
    children,
    ...htmlProps
  }: TextComponentProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  // Determine the element to render
  const Component = as ?? 'p';
  const resolvedFontFamily = fontFamily ?? (variant.startsWith('h') ? 'heading' : 'body');

  // Build className from utility props
  const textClassName = clsx(
    // Variant utilities
    variant && styles[`variant-${variant}`],

    // Color utilities
    color && styles[`color-${color}`],

    // Font family utilities
    styles[`fontFamily-${resolvedFontFamily}`],

    // Weight utilities
    weight && styles[`weight-${weight}`],

    // Alignment utilities
    align && styles[`align-${align}`],

    // Transform utilities
    transform && styles[`transform-${transform}`],

    // Custom className
    className
  );

  return (
    <Component ref={ref as React.Ref<never>} className={textClassName} {...htmlProps}>
      {children}
    </Component>
  );
};

// Forward ref with generic type support and displayName
export const Text = forwardRef(TextImpl) as (<T extends ElementType = 'p'>(
  props: WithElementRef<T, TextComponentProps<T>>
) => React.ReactElement) & { displayName?: string };
Text.displayName = 'Text';
