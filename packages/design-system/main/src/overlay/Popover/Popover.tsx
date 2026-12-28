'use client';

import type { ComponentPropsWithoutRef, ForwardedRef, ReactElement, ReactNode, RefObject } from 'react';
import { forwardRef, useId, useImperativeHandle, useRef } from 'react';
import { clsx } from 'clsx';

import type { OpenStateProps } from '../internal/useOpenState';
import { ParentShownContext, useCanShow } from '../internal/parentShown';
import { useOpenState } from '../internal/useOpenState';
import { getPopupTriggerProps, usePopup } from '../internal/usePopup';
import { useTrigger, useTriggerRef } from '../internal/useTrigger';
import styles from './Popover.module.css';

type CloseReason = 'trigger' | 'dismiss' | 'focus-out';

type PopoverOwnProps = {
  /**
   * Button that opens and closes the popover. A component must pass its ref and its props to the
   * button it renders, like `Button` and `IconButton`.
   */
  trigger: ReactElement;

  /** Content of the popover. */
  children: ReactNode;

  /**
   * Side of the trigger. The browser takes the other one when there is no room.
   * @default 'bottom'
   */
  placement?: 'top' | 'bottom';

  /**
   * Edge of the popover aligned with the same edge of the trigger, in the reading direction.
   * @default 'start'
   */
  align?: 'start' | 'center' | 'end';
};

type PopoverNameProps =
  | {
      /** Accessible name of the popover. Required, unless `aria-labelledby` is set. */
      'aria-label': string;
      /** Not available with `aria-label`. */
      'aria-labelledby'?: never;
    }
  | {
      /** `id` of the element that names the popover. Required, unless `aria-label` is set. */
      'aria-labelledby': string;
      /** Not available with `aria-labelledby`. */
      'aria-label'?: never;
    };

/** Props for the `Popover` component, including those of its `div` element. */
export type PopoverProps = OpenStateProps<CloseReason> &
  PopoverOwnProps &
  PopoverNameProps &
  Omit<
    ComponentPropsWithoutRef<'div'>,
    'popover' | 'role' | 'tabIndex' | 'children' | 'aria-label' | 'aria-labelledby'
  >;

type PopoverSurfaceProps = Omit<PopoverProps, 'trigger' | keyof OpenStateProps<CloseReason>> & {
  triggerRef: RefObject<HTMLElement | null>;
  forwardedRef: ForwardedRef<HTMLDivElement>;
  onRequestClose: (reason: CloseReason) => void;
};

/** The popover itself, mounted while it is open. */
const PopoverSurface = ({
  triggerRef,
  forwardedRef,
  onRequestClose,
  placement = 'bottom',
  align = 'start',
  className,
  children,
  ...props
}: PopoverSurfaceProps) => {
  const surfaceRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => surfaceRef.current!, []);

  const isShown = usePopup({
    surfaceRef,
    triggerRef,
    onShow: () => surfaceRef.current!.focus({ preventScroll: true }),
    onDismiss: () => onRequestClose('dismiss'),
    onFocusOut: () => onRequestClose('focus-out'),
  });

  return (
    <div
      {...props}
      ref={surfaceRef}
      popover="auto"
      role="dialog"
      tabIndex={-1}
      data-placement={placement}
      data-align={align}
      className={clsx(styles.popover, className)}
    >
      <ParentShownContext.Provider value={isShown}>{children}</ParentShownContext.Provider>
    </div>
  );
};

/**
 * Content next to a button, which opens and closes it. The page around it stays usable.
 *
 * Accessibility contract: a non-modal `dialog` role, named by the required `aria-label` or
 * `aria-labelledby`. The trigger has `aria-haspopup="dialog"`, `aria-expanded` and, while the popover
 * is open, `aria-controls`. The keyboard focus moves to the popover when it opens, and Tab goes on to
 * its content, then to what follows the trigger. Escape, a press outside, a press on the trigger, and
 * the focus leaving both close it, one popover at a time for Escape. The focus returns to the trigger
 * unless it is already elsewhere. The popover is not rendered while it is closed.
 *
 * @example
 * ```tsx
 * <Popover aria-label="Filters" trigger={<Button>Filters</Button>}>
 *   <Checkbox label="Paid" />
 * </Popover>
 *
 * // Controlled, to close it from its content
 * <Popover open={open} onOpenChange={setOpen} aria-labelledby={titleId} trigger={<Button>Export</Button>}>
 *   …
 * </Popover>
 * ```
 */
export const Popover = forwardRef<HTMLDivElement, PopoverProps>(
  ({ trigger, open: controlledOpen, defaultOpen, onOpenChange, id: ownId, ...props }, ref) => {
    const [open, requestOpen] = useOpenState({ open: controlledOpen, defaultOpen, onOpenChange });
    const canShow = useCanShow();
    const isPresent = canShow && open;
    const generatedId = `lufa-popover-${useId()}`;
    const id = ownId ?? generatedId;
    const triggerRef = useTriggerRef();
    const triggerElement = useTrigger(
      trigger,
      triggerRef,
      getPopupTriggerProps('dialog', { id, isPresent, onPress: () => requestOpen(!open, 'trigger') })
    );

    return (
      <>
        {triggerElement}
        {isPresent && (
          <PopoverSurface
            {...(props as Omit<PopoverSurfaceProps, 'triggerRef' | 'forwardedRef' | 'onRequestClose'>)}
            id={id}
            triggerRef={triggerRef}
            forwardedRef={ref}
            onRequestClose={(reason) => requestOpen(false, reason)}
          />
        )}
      </>
    );
  }
);
Popover.displayName = 'Popover';
