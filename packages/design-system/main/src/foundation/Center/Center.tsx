import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { forwardRef } from 'react';
import type { BoxComponentProps, BoxProps } from '@foundation/Box/Box';
import { Box } from '@foundation/Box/Box';
import { clsx } from 'clsx';

import type { WithElementRef } from '../../utils/polymorphic';
import styles from './Center.module.css';

export type CenterProps<T extends ElementType = 'div'> = BoxProps<T> & {
  /**
   * If true, sets display to inline-flex
   */
  inline?: boolean;
};

type CenterComponentProps<T extends ElementType> = CenterProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof CenterProps<T>>;

/**
 * Center Component
 *
 * A layout primitive that centers its content horizontally and vertically.
 * It is a shorthand for <Flex align="center" justify="center">.
 * Inherits all Box props including responsive visibility controls.
 *
 * Accessibility contract: Center adds no role or keyboard behavior; choose a semantic `as`
 * element matching the content. Centering does not change the reading order. Content larger than
 * the container overflows on both sides, and a scrolling ancestor cannot reach the start of it.
 *
 * @example
 * ```tsx
 * <Center>
 *   <Icon name="check" />
 * </Center>
 *
 * // Responsive visibility
 * <Center hide={{ base: true, sm: false }}>
 *   <DesktopCenteredContent />
 * </Center>
 * ```
 */
const CenterImpl = <T extends ElementType = 'div'>(
  { inline, className, ...props }: CenterComponentProps<T>,
  ref: React.ForwardedRef<Element>
) => {
  return (
    <Box<T>
      ref={ref as React.Ref<never>}
      className={clsx(styles.center, inline && styles.inline, className)}
      {...(props as BoxComponentProps<T>)}
    />
  );
};

export const Center = forwardRef(CenterImpl) as (<T extends ElementType = 'div'>(
  props: WithElementRef<T, CenterComponentProps<T>>
) => React.ReactElement) & { displayName?: string };
Center.displayName = 'Center';
