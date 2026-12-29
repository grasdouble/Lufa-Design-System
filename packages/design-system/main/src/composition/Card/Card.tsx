import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { forwardRef } from 'react';
import { clsx } from 'clsx';

import type { WithElementRef } from '../../utils/polymorphic';
import styles from './Card.module.css';

/**
 * Card Component - Surface Container
 *
 * A container component to group content with a background, border, and shadow.
 *
 * @example
 * ```tsx
 * <Card>
 *   <Text>Card Content</Text>
 * </Card>
 * ```
 */

export type CardProps<T extends ElementType = 'div'> = {
  /**
   * HTML element to render
   * @default 'div'
   */
  as?: T;

  /** Card padding token scale. Defaults to `md`, preserving the current spacing. */
  padding?: 'sm' | 'md' | 'lg';

  /** Card corner-radius token scale. Defaults to `md`, the standard content-card radius. */
  radius?: 'sm' | 'md' | 'lg';

  /** Card elevation token scale. Defaults to `none` for a flat content-card surface. */
  shadow?: 'none' | 'sm' | 'md' | 'lg';

  /**
   * Additional CSS classes
   */
  className?: string;

  /**
   * Card content
   */
  children?: React.ReactNode;
};

type CardComponentProps<T extends ElementType> = CardProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof CardProps<T>>;

/**
 * Card component with ref forwarding.
 *
 * Accessibility contract: Card adds no role, accessible name, or keyboard behavior; choose a
 * semantic `as` element such as `article` or `section` when the group has a meaning of its own.
 * Border, radius, and shadow are decorative. Content that overflows is clipped, including the
 * focus ring of a control moved out to the edge: keep interactive content inside the padding.
 */
const CardImpl = <T extends ElementType = 'div'>(
  { as, className, children, padding = 'md', radius = 'md', shadow = 'none', ...props }: CardComponentProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  const Component = as ?? 'div';

  return (
    <Component
      ref={ref as React.Ref<never>}
      className={clsx(
        styles.card,
        styles[`padding-${padding}`],
        styles[`radius-${radius}`],
        styles[`shadow-${shadow}`],
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
};

export const Card = forwardRef(CardImpl) as (<T extends ElementType = 'div'>(
  props: WithElementRef<T, CardComponentProps<T>>
) => React.ReactElement) & { displayName?: string };
Card.displayName = 'Card';
