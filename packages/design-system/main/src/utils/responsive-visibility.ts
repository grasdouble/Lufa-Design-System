/**
 * Responsive Visibility Utilities
 *
 * Helper functions and types for implementing responsive show/hide behavior
 * across Lufa Design System components.
 *
 * @module utils/responsive-visibility
 */

/**
 * Breakpoint keys from Lufa token system
 * Matches primitives in: tokens/src/primitives/breakpoint.json
 */
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * Breakpoint values in pixels (must match token definitions)
 */
export const BREAKPOINTS: Record<Breakpoint, number> = {
  xs: 320,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

/**
 * Responsive value that can be a boolean or object with breakpoint keys
 *
 * @example
 * ```tsx
 * // Simple boolean
 * show={true}
 *
 * // Responsive object (show on mobile, hide on desktop)
 * show={{ base: true, md: false }}
 * ```
 */
export type ResponsiveValue<T> =
  | T
  | {
      /** Base value (applies to all breakpoints unless overridden) */
      base?: T;
      /** Extra small breakpoint (320px+) */
      xs?: T;
      /** Small breakpoint (640px+) */
      sm?: T;
      /** Medium breakpoint (768px+) */
      md?: T;
      /** Large breakpoint (1024px+) */
      lg?: T;
      /** Extra large breakpoint (1280px+) */
      xl?: T;
      /** 2X extra large breakpoint (1536px+) */
      '2xl'?: T;
    };

/**
 * Props for responsive visibility control
 *
 * Combined props are intersected: the element is visible only where all of them allow it.
 */
export type ResponsiveVisibilityProps = {
  /**
   * Control element visibility at different breakpoints
   *
   * @example
   * ```tsx
   * // Show only on mobile
   * <Box show={{ base: true, md: false }}>Mobile only</Box>
   *
   * // Show only on desktop
   * <Box show={{ base: false, md: true }}>Desktop only</Box>
   * ```
   */
  show?: ResponsiveValue<boolean>;

  /**
   * Hide element at different breakpoints (opposite of show)
   *
   * @example
   * ```tsx
   * // Hide on mobile
   * <Box hide={{ base: true, md: false }}>Desktop only</Box>
   *
   * // Hide on desktop
   * <Box hide={{ base: false, md: true }}>Mobile only</Box>
   * ```
   */
  hide?: ResponsiveValue<boolean>;

  /**
   * Hide element from this breakpoint and up
   *
   * @example
   * ```tsx
   * // Hidden on md, lg, xl, 2xl
   * <Box hideFrom="md">Mobile/tablet only</Box>
   * ```
   */
  hideFrom?: Breakpoint;

  /**
   * Show element from this breakpoint and up (hidden below).
   * Combine with `hideFrom` to limit visibility to the range between both breakpoints.
   *
   * @example
   * ```tsx
   * // Visible on lg, xl, 2xl only
   * <Box showFrom="lg">Desktop only</Box>
   * ```
   */
  showFrom?: Breakpoint;
};

/** Viewport ranges in ascending order; each one ends where the next begins. */
const VIEWPORT_RANGES = ['base', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;

/**
 * Resolve a responsive boolean for every viewport range, carrying each value
 * forward until a wider breakpoint overrides it.
 */
function resolveAcrossRanges(value: ResponsiveValue<boolean>, fallback: boolean): boolean[] {
  if (typeof value !== 'object') return VIEWPORT_RANGES.map(() => value);

  let current = fallback;
  return VIEWPORT_RANGES.map((range) => (current = value[range] ?? current));
}

/**
 * Generate CSS class names for responsive visibility
 *
 * An element is visible in a viewport range only when every provided prop allows
 * it: `show`, `hide`, `showFrom`, and `hideFrom` are intersected. Responsive
 * objects cascade upwards, so `show={{ base: true, md: false }}` hides the
 * element from md onwards.
 *
 * Only hiding classes are returned. A visible element therefore keeps the
 * display type of its own component.
 *
 * @param props - Responsive visibility props
 * @returns Array of CSS class names to apply
 */
export function getResponsiveVisibilityClasses(props: ResponsiveVisibilityProps): string[] {
  const { show, hide, showFrom, hideFrom } = props;
  if (show === undefined && hide === undefined && !showFrom && !hideFrom) return [];

  const shown = resolveAcrossRanges(show ?? true, true);
  const hidden = resolveAcrossRanges(hide ?? false, false);
  const firstVisible = showFrom ? VIEWPORT_RANGES.indexOf(showFrom) : 0;
  const firstHidden = hideFrom ? VIEWPORT_RANGES.indexOf(hideFrom) : VIEWPORT_RANGES.length;

  const hiddenRanges = VIEWPORT_RANGES.filter(
    (_, index) => !shown[index] || hidden[index] || index < firstVisible || index >= firstHidden
  );

  if (hiddenRanges.length === VIEWPORT_RANGES.length) return ['lufa-hide'];
  return hiddenRanges.map((range) => `lufa-hide-at-${range}`);
}

/**
 * Get aria-hidden attribute value based on visibility props
 *
 * Elements that are visually hidden should be marked as aria-hidden
 * for accessibility.
 *
 * @param props - Responsive visibility props
 * @returns true if element is hidden, undefined otherwise
 */
export function getAriaHiddenAttribute(props: ResponsiveVisibilityProps): true | undefined {
  // If simple boolean hide/show
  if (props.hide === true || props.show === false) {
    return true;
  }

  // For responsive values, we can't determine aria-hidden statically
  // (it depends on viewport), so return undefined and let CSS handle it
  return undefined;
}
