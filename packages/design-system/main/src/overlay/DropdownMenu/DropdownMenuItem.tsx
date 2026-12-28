'use client';

import type { ElementType, MouseEvent, PointerEvent, ReactElement } from 'react';
import { forwardRef, useContext } from 'react';
import { clsx } from 'clsx';

import type { IconSource } from '../../content/Icon';
import type { VisibleLabel } from '../../interaction/ChoiceControl';
import type { PolymorphicProps, PolymorphicPropsWithRef } from '../../utils/polymorphic';
import { SourceIcon } from '../../content/Icon/SourceIcon';
import styles from './DropdownMenu.module.css';
import { DropdownMenuContext } from './DropdownMenuContext';

type DropdownMenuItemOwnProps = {
  /** Text of the item, which is also its accessible name. */
  children: VisibleLabel;

  /** Decorative icon before the text: a name, or an SVG element such as `<Rocket />`. */
  icon?: IconSource;

  /**
   * `danger` for an action that destroys something.
   * @default 'default'
   */
  variant?: 'default' | 'danger';

  /**
   * Prevents the selection. The item can still receive the focus.
   * @default false
   */
  disabled?: boolean;

  /**
   * Called when the item is selected, after the menu is closed and the focus is back on the trigger:
   * a modal opened here gives the focus back to the trigger. `preventDefault()` in `onClick` keeps the
   * menu open and prevents this call.
   */
  onSelect?: () => void;

  /** Not available: an item is always a `menuitem`. */
  role?: never;

  /** Not available: the menu moves the focus. */
  tabIndex?: never;
};

/** Props for the `DropdownMenuItem` component, including those of the element selected through `as`. */
export type DropdownMenuItemProps<T extends ElementType = 'button'> = PolymorphicProps<T, DropdownMenuItemOwnProps>;

/**
 * Action of a `DropdownMenu`.
 *
 * Accessibility contract: a `menuitem` role on a native button, or on the element of `as`, named by
 * its text. The keyboard interactions are those of the menu. A link stays a link: Enter follows it,
 * also with a modifier key. `disabled` sets `aria-disabled`, and removes the destination of a link.
 *
 * @example
 * ```tsx
 * <DropdownMenuItem icon="download" onSelect={download}>Download</DropdownMenuItem>
 *
 * <DropdownMenuItem as="a" href="/invoices/42">Open</DropdownMenuItem>
 * ```
 */
export const DropdownMenuItem = forwardRef<HTMLButtonElement, DropdownMenuItemProps>(
  (
    {
      as,
      children,
      icon,
      variant = 'default',
      disabled = false,
      onSelect,
      onClick,
      onAuxClick,
      onPointerMove,
      className,
      ...props
    },
    ref
  ) => {
    const closeMenu = useContext(DropdownMenuContext);
    if (!closeMenu) throw new Error('DropdownMenuItem must be used inside a DropdownMenu.');
    const Component = (as ?? 'button') as ElementType;

    return (
      <Component
        type={Component === 'button' ? 'button' : undefined}
        {...props}
        // A link without a destination cannot be followed
        {...(disabled && Component === 'a' && { href: undefined })}
        ref={ref}
        role="menuitem"
        tabIndex={-1}
        aria-disabled={disabled || undefined}
        className={clsx(styles.item, variant === 'danger' && !disabled && styles.danger, className)}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
          if (event.defaultPrevented) return;
          closeMenu();
          onSelect?.();
        }}
        onAuxClick={(event: MouseEvent<HTMLButtonElement>) => {
          // A middle click follows a link too.
          if (disabled) event.preventDefault();
          else onAuxClick?.(event);
        }}
        onPointerMove={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerMove?.(event);
          if (event.pointerType === 'mouse' && document.activeElement !== event.currentTarget) {
            event.currentTarget.focus({ preventScroll: true });
          }
        }}
      >
        {icon && <SourceIcon source={icon} size="sm" />}
        <span className={styles.label}>{children}</span>
      </Component>
    );
  }
  // The event and ref types follow `as`, which the implementation does not know
) as (<T extends ElementType = 'button'>(
  props: PolymorphicPropsWithRef<T, DropdownMenuItemOwnProps>
) => ReactElement) & {
  displayName?: string;
};
DropdownMenuItem.displayName = 'DropdownMenuItem';
