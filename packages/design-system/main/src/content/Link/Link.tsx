import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import styles from './Link.module.css';

/**
 * Link Component - Inline Anchor Element
 *
 * A flexible, polymorphic inline link component for embedding styled anchors
 * inside text content. Uses DS tokens exclusively and inherits font properties
 * from the surrounding context.
 *
 * Features:
 * - Two visual variants (underline, plain)
 * - Four functional colors (primary, secondary, tertiary, inverse)
 * - Animated border-bottom on hover (underline variant)
 * - Accessible: native `<a>` semantics with visible focus ring
 * - Auto `rel="noopener noreferrer"` when `target="_blank"`
 * - Polymorphic `as` prop for router link integration
 * - Inherits font-size and font-weight from parent context
 * - Token-based design (semantic layer tokens)
 *
 * Accessibility contract:
 * - Use the default anchor with href for navigation; Enter follows its destination.
 * - Use as="button" for inline actions; Enter and Space activate the native button.
 *   Its default type="button" prevents form submission, and disabled uses native behavior.
 * - Both interactive elements retain a visible token-based keyboard focus indicator.
 * - Provide an accessible name through children or aria-label. Custom components must
 *   preserve the appropriate keyboard behavior, semantics, and forwarded ref.
 *
 * @example
 * ```tsx
 * // Default inline link
 * <Link href="https://github.com/noofreuuuh" target="_blank">
 *   noofreuuuh
 * </Link>
 *
 * // Inside a Text component
 * <Text as="p" variant="body-large" color="secondary">
 *   My work is split between{' '}
 *   <Link href="https://github.com/noofreuuuh" target="_blank">noofreuuuh</Link>
 *   {' '}and{' '}
 *   <Link href="https://github.com/smouillour" target="_blank">smouillour</Link>.
 * </Text>
 *
 * // Plain variant (no underline)
 * <Link href="/home" variant="plain" color="primary">Home</Link>
 *
 * // Router link integration
 * <Link as={RouterLink} to="/about">About</Link>
 * ```
 */

// ============================================
// TYPES
// ============================================

/**
 * Link variant values — controls visual style
 * - `underline`: colored text + animated border-bottom on hover
 * - `plain`:     no underline, color only
 */
type VariantValue = 'underline' | 'plain';

/**
 * Link color values — functional link colors
 * - `primary`:   brand link color (--lufa-semantic-interactive-link-default)
 * - `secondary`: subdued link for de-emphasized content
 * - `tertiary`:  very subtle, for footer-style links
 * - `inverse`:   white link for use on dark/primary backgrounds
 */
type ColorValue = 'primary' | 'secondary' | 'tertiary' | 'inverse';

/**
 * Link component props
 *
 * Generic type T allows proper typing when using `as` prop
 */
export type LinkProps<T extends ElementType = 'a'> = {
  /**
   * HTML element or component to render
   * @default 'a'
   */
  as?: T;

  /**
   * Destination URL
   */
  href?: string;

  /**
   * Link target — where to open the URL. Custom components receive it only when passed.
   * @default '_self' for a native anchor
   */
  target?: '_self' | '_blank';

  /**
   * Rel attribute — defaults to "noopener noreferrer" when target="_blank"
   */
  rel?: string;

  /**
   * Visual style variant
   * @default 'underline'
   */
  variant?: VariantValue;

  /**
   * Text color
   * - `primary` (default): brand link color, visually distinct from surrounding text
   * - `secondary`: subdued
   * - `tertiary`: very subtle
   * - `inverse`: white, for use on dark/primary-colored backgrounds
   */
  color?: ColorValue;

  /**
   * Additional CSS classes
   * @default undefined
   */
  className?: string;

  /**
   * Link content
   */
  children?: React.ReactNode;
};

/**
 * Combined props type including element-specific props
 */
type LinkComponentProps<T extends ElementType> = LinkProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof LinkProps<T>>;

// ============================================
// COMPONENT
// ============================================

/**
 * Link component with ref forwarding
 */
const LinkImpl = <T extends ElementType = 'a'>(
  { as, href, target, rel, variant = 'underline', color, className, children, ...htmlProps }: LinkComponentProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  // Determine the element to render
  const Component = as ?? 'a';

  // Resolve color — defaults to 'primary' when not specified
  const resolvedColor = color ?? 'primary';

  // Auto-apply rel="noopener noreferrer" when target="_blank" for security
  const resolvedRel = rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined);

  // Build className from utility props
  const linkClassName = clsx(
    // Base link class
    styles.link,

    // Variant utilities
    styles[`variant-${variant}`],

    // Color utilities
    styles[`color-${resolvedColor}`],

    // Custom className
    className
  );

  // Native non-anchor elements (e.g. span, button) must not receive href/target/rel.
  // Custom components (e.g. a router link) may build their own href, so they receive
  // exactly what the consumer passed, plus the safe rel for new tabs.
  let anchorProps = {};
  if (typeof Component !== 'string') {
    anchorProps = {
      ...(href !== undefined && { href }),
      ...(target !== undefined && { target }),
      ...(resolvedRel !== undefined && { rel: resolvedRel }),
    };
  } else if (Component === 'a' && href !== undefined) {
    anchorProps = { href, target: target ?? '_self', rel: resolvedRel };
  }

  // Default type="button" for native <button> to prevent accidental form submission.
  const buttonProps = Component === 'button' && !('type' in htmlProps) ? { type: 'button' as const } : {};

  return (
    <Component ref={ref as React.Ref<never>} className={linkClassName} {...buttonProps} {...anchorProps} {...htmlProps}>
      {children}
    </Component>
  );
};

// Forward ref with generic type support and displayName
export const Link = forwardRef(LinkImpl) as (<T extends ElementType = 'a'>(
  props: LinkComponentProps<T> & { ref?: React.Ref<React.ComponentRef<T>> }
) => React.ReactElement) & { displayName?: string };
Link.displayName = 'Link';
