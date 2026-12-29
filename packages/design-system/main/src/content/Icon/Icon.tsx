import type { ComponentPropsWithoutRef, ElementType, ReactElement } from 'react';
import { forwardRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Download,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  Home,
  Info,
  Loader2,
  Menu,
  Minus,
  Plus,
  Save,
  Search,
  Settings,
  Star,
  Trash,
  Upload,
  User,
  X,
  XCircle,
} from 'lucide-react';

import type { IconSize } from '../../utils/component-values';
import type { WithElementRef } from '../../utils/polymorphic';
import styles from './Icon.module.css';

/**
 * Icon Component - SVG Icon Wrapper with Lucide React Integration
 *
 * A flexible icon component that provides uniform SVG rendering with semantic sizing
 * and coloring based on design tokens. Integrates with Lucide React icon library.
 *
 * Features:
 * - String-based icon name API (`<Icon name="user" />`)
 * - Size variants (xs, sm, md, lg, xl) using semantic tokens
 * - Semantic color values (currentColor, primary, secondary, success, error, etc.)
 * - Accessibility support (title prop for screen readers, aria-hidden for decorative)
 * - Polymorphic `as` prop for semantic HTML elements
 * - Performance-optimized (CSS classes, not inline styles)
 * - Token-based design (semantic layer tokens)
 *
 * @example
 * ```tsx
 * // Basic icon
 * <Icon name="user" />
 *
 * // Icon with size and color
 * <Icon name="check" size="lg" color="success" />
 *
 * // Accessible icon with title
 * <Icon name="alert-circle" color="error" title="Error notification" />
 *
 * // Decorative icon (no title)
 * <Icon name="chevron-right" size="sm" />
 *
 * // Your own icon
 * <Icon size="lg" color="success">
 *   <Rocket />
 * </Icon>
 * ```
 */

// ============================================
// ICON MAPPING
// ============================================

// Written out: a type taken from ICON_MAP would bring the types of lucide-react, which consumers do not
// install, into the published declarations.
/** Valid icon names. */
export type IconName =
  | 'user'
  | 'home'
  | 'settings'
  | 'menu'
  | 'search'
  | 'check'
  | 'x'
  | 'plus'
  | 'minus'
  | 'edit'
  | 'trash'
  | 'save'
  | 'download'
  | 'upload'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevrons-up-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'alert-circle'
  | 'info'
  | 'check-circle'
  | 'x-circle'
  | 'loader'
  | 'external-link'
  | 'eye'
  | 'eye-off'
  | 'heart'
  | 'star';

/**
 * What the props that show an icon accept: a name, or an SVG element such as `<Rocket />`.
 *
 * The element takes the size and the colour of the place where it is shown. It needs a `viewBox` to
 * scale, and `currentColor` to follow the colour.
 */
export type IconSource = IconName | ReactElement;

/**
 * Map of icon names to Lucide React components
 * To add an icon, also add its name to `IconName`
 */
const ICON_MAP: Record<IconName, LucideIcon> = {
  // User & Navigation
  user: User,
  home: Home,
  settings: Settings,
  menu: Menu,
  search: Search,

  // Actions
  check: Check,
  x: X,
  plus: Plus,
  minus: Minus,
  edit: Edit,
  trash: Trash,
  save: Save,
  download: Download,
  upload: Upload,

  // Chevrons
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevrons-up-down': ChevronsUpDown,

  // Arrows
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,

  // Status
  'alert-circle': AlertCircle,
  info: Info,
  'check-circle': CheckCircle,
  'x-circle': XCircle,
  loader: Loader2,

  // Miscellaneous
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  heart: Heart,
  star: Star,
};

// ============================================
// TYPES
// ============================================

/**
 * Size variant values
 * Maps to: --lufa-semantic-ui-icon-{size}
 */
/**
 * Color variant values based on semantic tokens
 * Maps to: --lufa-semantic-ui-text-{color} or currentColor
 */
type ColorValue = 'currentColor' | 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info' | 'muted';

/** Props of `Icon`, whatever it shows. */
type IconBaseProps<T extends ElementType> = {
  /**
   * HTML element to render as container
   * @default 'span'
   */
  as?: T;

  /**
   * Size variant
   * @default 'md'
   */
  size?: IconSize;

  /**
   * Color variant (semantic colors)
   * @default 'currentColor'
   */
  color?: ColorValue;

  /**
   * Accessible title for the icon (screen readers)
   * If not provided, icon is decorative (aria-hidden="true")
   */
  title?: string;

  /**
   * Additional CSS classes
   * @default undefined
   */
  className?: string;
};

/**
 * Props of an icon chosen by its name
 *
 * Generic type T allows proper typing when using `as` prop
 */
export type IconProps<T extends ElementType = 'span'> = IconBaseProps<T> & {
  /**
   * Icon name from Lucide React library
   * @see https://lucide.dev/icons
   */
  name: IconName;

  /** Not available with `name`. */
  children?: never;
};

/** Props of an icon that the consumer brings. */
export type CustomIconProps<T extends ElementType = 'span'> = IconBaseProps<T> & {
  /** Not available with an SVG. */
  name?: never;

  /**
   * One SVG element, for an icon that has no name here. It needs a `viewBox` to scale, and `currentColor` to
   * follow `color`. Its own size, title and role are ignored.
   */
  children: ReactElement;
};

/**
 * Combined props type including element-specific props
 */
type IconComponentProps<T extends ElementType> = (IconProps<T> | CustomIconProps<T>) &
  Omit<ComponentPropsWithoutRef<T>, keyof IconProps<T>>;

// ============================================
// COMPONENT
// ============================================

/**
 * Icon component with ref forwarding.
 *
 * Accessibility contract: icons without `title` are decorative and hidden from
 * assistive technology. A titled icon has `role="img"` and `title` as its accessible
 * name; do not repeat adjacent visible text in it. This also holds for an SVG in `children`, whose own
 * title and role are hidden. Icon has no keyboard behavior:
 * place it in a button or link, which needs its own name when the icon is decorative.
 */
const IconImpl = <T extends ElementType = 'span'>(
  { as, name, children, size = 'md', color = 'currentColor', title, className, ...htmlProps }: IconComponentProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  // Determine the element to render
  const Component = as ?? 'span';

  // Get the Lucide icon component
  const LucideIcon = name && ICON_MAP[name];

  // Guard: if icon name is not in map, render nothing or fallback
  if (!LucideIcon && !children) {
    console.warn(`Icon "${name}" not found in ICON_MAP. Available icons:`, Object.keys(ICON_MAP).join(', '));
    return null;
  }

  // Build className from utility props
  const iconClassName = clsx(
    // Base icon class
    styles.icon,

    // Size utilities
    size && styles[`size-${size}`],

    // Color utilities
    color && styles[`color-${color}`],

    // Custom className
    className
  );

  // Determine accessibility attributes
  const isDecorative = !title;
  const ariaHidden = isDecorative ? true : undefined;
  const role = !isDecorative ? 'img' : undefined;
  const ariaLabel = title ?? undefined;

  return (
    <Component
      ref={ref as React.Ref<never>}
      className={iconClassName}
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
      role={role}
      {...htmlProps}
    >
      {LucideIcon ? (
        <LucideIcon strokeWidth={2} aria-hidden="true" />
      ) : (
        // Neither read nor cloned: an element from a server component can be a lazy node, without props.
        <span className={styles.custom} aria-hidden="true">
          {children}
        </span>
      )}
    </Component>
  );
};

// Forward ref with generic type support
// Note: Icon requires explicit typing due to required 'name' prop
export const Icon = forwardRef<Element, IconComponentProps<'span'>>(
  IconImpl as React.ForwardRefRenderFunction<Element, IconComponentProps<'span'>>
) as (<T extends ElementType = 'span'>(props: WithElementRef<T, IconComponentProps<T>>) => React.ReactElement) & {
  displayName?: string;
};
Icon.displayName = 'Icon';
