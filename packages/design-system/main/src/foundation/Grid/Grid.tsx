import type { ElementType } from 'react';
import { forwardRef } from 'react';
import type { BoxComponentProps } from '@foundation/Box/Box';
import { Box } from '@foundation/Box/Box';
import { clsx } from 'clsx';

import type { LayoutAlign } from '../../utils/component-values';
import type { WithElementRef } from '../../utils/polymorphic';
import type { ResponsiveValue } from '../../utils/responsive-visibility';
import { getResponsiveLayoutClasses } from '../../utils/responsive-layout';
import styles from './Grid.module.css';

export type GridProps<T extends ElementType = 'div'> = BoxComponentProps<T> & {
  /**
   * Number of columns
   * Accepts a responsive map using the DS breakpoints.
   * @example { base: 1, md: 2, lg: 3 }
   */
  columns?: ResponsiveValue<1 | 2 | 3 | 4 | 5 | 6 | 12>;
  /**
   * Gap between items (shorthand for row-gap and column-gap)
   */
  gap?: 'none' | 'tight' | 'compact' | 'default' | 'comfortable' | 'spacious';
  /**
   * Column gap
   */
  gapX?: 'none' | 'tight' | 'compact' | 'default' | 'comfortable' | 'spacious';
  /**
   * Row gap
   */
  gapY?: 'none' | 'tight' | 'compact' | 'default' | 'comfortable' | 'spacious';
  /**
   * Align items (align-items)
   */
  align?: LayoutAlign;
  /**
   * Justify items (justify-items): places each item in its cell, so there is no `space-between`
   */
  justify?: Exclude<LayoutAlign, 'baseline'>;
  /**
   * If true, sets display to inline-grid
   */
  inline?: boolean;
};

/**
 * Grid Component
 *
 * A layout primitive for CSS Grid layouts, including responsive column counts.
 * Inherits all Box props including responsive visibility controls.
 *
 * Accessibility contract: Grid is a visual layout, not the ARIA `grid` widget: it adds no role
 * or keyboard behavior. Choose a semantic `as` element matching the content, such as `ul` for a
 * list of items. Column changes never reorder children, so reading and tab order follow the markup.
 *
 * @example
 * ```tsx
 * <Grid columns={2} gap="default">
 *   <div>Column 1</div>
 *   <div>Column 2</div>
 * </Grid>
 *
 * // Responsive columns
 * <Grid columns={{ base: 1, md: 2, lg: 3 }} gap="default">
 *   <Card />
 *   <Card />
 *   <Card />
 * </Grid>
 * ```
 */
const GridImpl = <T extends ElementType = 'div'>(
  { columns, gap, gapX, gapY, align, justify, inline, className, ...props }: GridProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  const gridClassName = clsx(
    styles.grid, // Base grid class
    typeof columns === 'number' && styles[`columns-${columns}`],
    ...getResponsiveLayoutClasses('grid', 'columns', columns),
    gap && styles[`gap-${gap}`],
    gapX && styles[`gapX-${gapX}`],
    gapY && styles[`gapY-${gapY}`],
    align && styles[`align-${align}`],
    justify && styles[`justify-${justify}`],
    inline && styles.inline,
    className
  );

  return <Box<T> ref={ref as React.Ref<never>} className={gridClassName} {...(props as BoxComponentProps<T>)} />;
};

export const Grid = forwardRef(GridImpl) as (<T extends ElementType = 'div'>(
  props: WithElementRef<T, GridProps<T>>
) => React.ReactElement) & { displayName?: string };
Grid.displayName = 'Grid';
