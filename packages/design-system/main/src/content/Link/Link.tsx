import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { WithElementRef } from '../../utils/polymorphic';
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
 * - Underline at rest that thickens on hover and keyboard focus (underline variant)
 * - Accessible: native `<a>` semantics with visible focus ring
 * - Auto `rel="noopener noreferrer"` when `target="_blank"`
 * - Polymorphic `as` prop for router link integration
 * - Inherits font-size and font-weight from parent context
 * - Token-based design (semantic layer tokens)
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
 * // Plain variant (no underline): navigation only, never inside body text
 * <nav aria-label="Main">
 *   <Link href="/home" variant="plain">Home</Link>
 * </nav>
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
 * - `underline`: underlined at rest, thicker line on hover and keyboard focus
 * - `plain`:     never underlined, color only; for navigation and other lists of links, not body text
 */
type VariantValue = 'underline' | 'plain';

/**
 * Link color values — functional link colors
 * - `primary`:   brand link color (--lufa-semantic-interactive-link-default)
 * - `secondary`: subdued link for de-emphasized content
 * - `tertiary`:  very subtle, for footer-style links
 * - `inverse`:   readable color for links on a primary-colored fill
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
   * - `underline` (default): visible underline at rest; required inside body text
   * - `plain`: no underline; only where the layout already identifies links (navigation,
   *   breadcrumbs, footers), because color alone does not meet WCAG 1.4.1 in running text
   * @default 'underline'
   */
  variant?: VariantValue;

  /**
   * Text color
   * - `primary` (default): brand link color, visually distinct from surrounding text
   * - `secondary`: subdued
   * - `tertiary`: very subtle
   * - `inverse`: for use on primary-colored fills; white or dark depending on the theme and mode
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
 *
 * Accessibility contract:
 * - Use the default anchor with href for navigation; Enter follows its destination.
 * - Use as="button" for inline actions; Enter and Space activate the native button.
 *   Its default type="button" prevents form submission, and disabled uses native behavior.
 * - Both interactive elements retain a visible token-based keyboard focus indicator.
 * - The default underline variant is recognizable without color (WCAG 1.4.1). Keep it for
 *   any link inside or next to text. Use variant="plain" only where position or structure
 *   already identifies a link: navigation menus, breadcrumbs, footers, or other lists of links.
 * - color="inverse" is readable only on a primary-colored fill; it follows the theme and mode,
 *   so it is dark text wherever the primary color is light.
 * - Provide an accessible name through children or aria-label. Custom components must
 *   preserve the appropriate keyboard behavior, semantics, and forwarded ref.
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
  props: WithElementRef<T, LinkComponentProps<T>>
) => React.ReactElement) & { displayName?: string };
Link.displayName = 'Link';
