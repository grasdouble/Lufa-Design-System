'use client';

import type { FocusEvent, PointerEvent, ReactElement } from 'react';
import { forwardRef, useId, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { OpenStateProps } from '../internal/useOpenState';
import { isShown, showAnchored } from '../internal/anchoredSurface';
import { useCanShow } from '../internal/parentShown';
import { useLatest } from '../internal/useLatest';
import { useOpenState } from '../internal/useOpenState';
import { useTrigger, useTriggerRef } from '../internal/useTrigger';
import styles from './Tooltip.module.css';

/** Props for the `Tooltip` component. */
export type TooltipProps = OpenStateProps<'hover' | 'focus' | 'dismiss'> & {
  /**
   * Element that the tooltip is about. It must be focusable, and pass its ref and its props to the
   * element it renders, like every component of the design system.
   */
  trigger: ReactElement;

  /** Short text. It cannot hold links or other controls: use a `Popover` for them. */
  children: string;

  /**
   * What the text is for the trigger: a `description`, added to its name, or the `label` of a
   * trigger that shows no text.
   * @default 'description'
   */
  purpose?: 'description' | 'label';

  /**
   * Side of the trigger. The browser takes the other one when there is no room.
   * @default 'top'
   */
  placement?: 'top' | 'bottom';
};

/**
 * Short text next to an element, shown while the pointer or the keyboard focus is on it.
 *
 * Accessibility contract: the trigger is linked to the text in the markup, whether the tooltip is
 * open or not. As a `description`, the text is a `tooltip` role referenced by `aria-describedby`,
 * after the descriptions that the trigger already has. As a `label`, it is the `aria-label` of the
 * trigger, and the visible text is hidden from assistive technology.
 * It opens on keyboard focus, and after a short delay on hover. It stays open while the pointer is
 * on the trigger or on the tooltip, or while the trigger has the focus. Escape closes it, and nothing
 * else: a modal behind it stays open. A press on the trigger closes it too. It does not open on
 * touch, so the text must not be needed to use the trigger. With reduced motion, it does not fade.
 *
 * @example
 * ```tsx
 * <Tooltip trigger={<Button>Publish</Button>}>Visible to everyone</Tooltip>
 *
 * // The text is the name of the trigger. IconButton does it with its `tooltip` prop.
 * <Tooltip purpose="label" trigger={<Button iconLeft="search" />}>Search</Tooltip>
 * ```
 */
export const Tooltip = forwardRef<HTMLElement, TooltipProps>(
  (
    {
      trigger,
      children,
      purpose = 'description',
      placement = 'top',
      open: controlledOpen,
      defaultOpen,
      onOpenChange,
      // Set by another overlay that has this tooltip as its trigger
      ...triggerProps
    },
    ref
  ) => {
    const [open, requestOpen] = useOpenState({ open: controlledOpen, defaultOpen, onOpenChange });
    const [isDelayed, setDelayed] = useState(false);
    const canShow = useCanShow();
    const isPresent = canShow && open;
    const id = `lufa-tooltip-${useId()}`;
    const triggerRef = useTriggerRef();
    const tooltipRef = useRef<HTMLSpanElement>(null);
    const isLabel = purpose === 'label';

    const dismiss = useLatest(() => requestOpen(false, 'dismiss'));
    useLayoutEffect(() => {
      if (!isPresent) return undefined;
      const tooltip = tooltipRef.current!;
      const show = () => showAnchored(tooltip, triggerRef.current!);
      let hide = show();
      // Again if the browser refused, because it was closing the popup that gives the focus back to this trigger.
      const retry = isShown(tooltip)
        ? undefined
        : setTimeout(() => {
            hide();
            hide = show();
          });

      // Before the elements of the page, wherever the focus is.
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return;
        flushSync(() => dismiss.current());
        // Keeps the overlay behind it open. A tooltip that its parent does not close leaves the key to that overlay.
        if (!tooltip.hasAttribute('data-open')) event.preventDefault();
      };
      document.addEventListener('keydown', handleKeyDown, { capture: true });
      return () => {
        document.removeEventListener('keydown', handleKeyDown, { capture: true });
        clearTimeout(retry);
        hide();
      };
    }, [isPresent, dismiss, triggerRef]);

    const handlePointerLeave = ({ relatedTarget }: PointerEvent<HTMLElement>) => {
      const elements = [triggerRef.current!, tooltipRef.current!];
      const isStillOver = relatedTarget instanceof Node && elements.some((element) => element.contains(relatedTarget));
      if (!isStillOver && !triggerRef.current!.matches(':focus-visible')) requestOpen(false, 'hover');
    };

    const ownTrigger = useTrigger(trigger, triggerRef, {
      'aria-describedby': isLabel ? undefined : id,
      'aria-label': isLabel ? children : undefined,
      onPointerEnter: ({ pointerType }: PointerEvent<HTMLElement>) => {
        if (pointerType === 'touch' || open) return;
        setDelayed(true);
        requestOpen(true, 'hover');
      },
      onPointerLeave: handlePointerLeave,
      onFocus: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
        // The focus that comes back from a closed overlay is not a move to the trigger.
        const overlay = relatedTarget instanceof Element ? relatedTarget.closest('[popover], dialog') : null;
        const isReturning = overlay !== null && !overlay.contains(currentTarget);
        if (isReturning || !currentTarget.matches(':focus-visible')) return;
        setDelayed(false);
        requestOpen(true, 'focus');
      },
      onBlur: () => {
        const isHovered = triggerRef.current!.matches(':hover') || tooltipRef.current!.matches(':hover');
        if (!isHovered) requestOpen(false, 'focus');
      },
      onClick: () => requestOpen(false, 'dismiss'),
    });

    const triggerElement = useTrigger(ownTrigger, ref, triggerProps);

    return (
      <>
        {triggerElement}
        {/* An inline element, because the trigger can be in a paragraph */}
        <span
          ref={tooltipRef}
          id={id}
          role={isLabel ? undefined : 'tooltip'}
          aria-hidden={isLabel || undefined}
          popover="manual"
          data-open={isPresent || undefined}
          data-delayed={isDelayed || undefined}
          data-placement={placement}
          data-align="center"
          className={styles.tooltip}
          onPointerLeave={handlePointerLeave}
        >
          {children}
        </span>
      </>
    );
  }
);
Tooltip.displayName = 'Tooltip';
