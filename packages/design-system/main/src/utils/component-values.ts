/**
 * Semantic spacing values shared by layout components.
 */
export type SemanticSpacing = 'none' | 'tight' | 'compact' | 'default' | 'comfortable' | 'spacious';

/**
 * Position of the children on the cross axis, shared by the `align` prop of the layout components.
 */
export type LayoutAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';

/**
 * Distribution of the children on the main axis, shared by the `justify` prop of `Stack`, `Flex` and `Cluster`.
 */
export type LayoutJustify = 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';

/**
 * Standard component size values.
 */
export type ComponentSize = 'sm' | 'md' | 'lg';

/**
 * Semantic icon size values.
 */
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Maps control sizes to their visually balanced icon sizes.
 */
export const CONTROL_ICON_SIZE: Record<ComponentSize, IconSize> = {
  sm: 'xs',
  md: 'sm',
  lg: 'md',
};
