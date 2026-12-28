'use client';

import type { MouseEvent, RefObject } from 'react';
import { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { hasPopover, isShown, showAnchored } from './anchoredSurface';
import { useLatest } from './useLatest';

/** What the trigger of a popover or a menu needs. */
export const getPopupTriggerProps = (
  kind: 'dialog' | 'menu',
  popup: { id: string; isPresent: boolean; onPress: () => void }
) => ({
  'aria-haspopup': kind,
  'aria-expanded': popup.isPresent,
  'aria-controls': popup.isPresent ? popup.id : undefined,
  // A press on the trigger is then not a press outside, which would close the popup before the click opens it again.
  popoverTarget: popup.isPresent ? popup.id : undefined,
  onClick: (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented) return;
    // The component toggles the popup itself.
    event.preventDefault();
    // Safari does not focus a button on click, and the focus must be able to return to it.
    event.currentTarget.focus({ preventScroll: true });
    popup.onPress();
  },
});

type PopupOptions = {
  surfaceRef: RefObject<HTMLElement | null>;
  triggerRef: RefObject<HTMLElement | null>;
  /** Moves the focus into the popup, each time it is shown. */
  onShow: () => void;
  /** Escape, a press outside, or another popup that needs the place. */
  onDismiss: () => void;
  /** The focus went to an element that is neither in the popup nor its trigger. */
  onFocusOut: () => void;
};

/**
 * Shows a `popover="auto"` surface from its mounting to its unmounting, and gives the focus back to
 * the trigger if it is still inside at the end. Must be called by the component that renders the
 * surface. Returns whether the surface is shown.
 */
export function usePopup({ surfaceRef, triggerRef, ...handlers }: PopupOptions): boolean {
  const latest = useLatest(handlers);
  const [isPopupShown, setPopupShown] = useState(false);
  const hasGivenUp = useRef(false);
  const [nativeCloses, countNativeClose] = useReducer((count: number) => count + 1, 0);

  // Again after a native close, which the parent may have refused.
  useLayoutEffect(() => {
    const surface = surfaceRef.current!;
    const trigger = triggerRef.current!;
    const listeners = new AbortController();
    const { signal } = listeners;
    const isInside = (target: EventTarget | null) =>
      target instanceof Node && (surface.contains(target) || trigger.contains(target));
    let hadFocus = false;
    let isPressOutside = false;
    let pressCheck: ReturnType<typeof setTimeout>;
    let failureCheck: ReturnType<typeof setTimeout>;

    const dismiss = () => {
      isPressOutside = false;
      latest.current.onDismiss();
      countNativeClose();
    };

    // The browser takes the focus away when it closes a popup that its parent has opened.
    surface.addEventListener(
      'beforetoggle',
      ({ newState }) => {
        hadFocus = newState === 'closed' && surface.contains(document.activeElement);
      },
      { signal }
    );
    // The browser has closed the popup. A repeated effect also sends this event, with the popup open.
    surface.addEventListener('toggle', () => !isShown(surface) && dismiss(), { signal });

    // That event comes late: a press on the trigger before it must find the popup already closed. The click
    // of a pointer has a `detail`, and is left out: the browser may have closed the popup for that press.
    for (const type of ['pointerdown', 'keydown', 'click'] as const) {
      trigger.addEventListener(
        type,
        ({ detail }) => {
          if (detail === 0 && !isShown(surface)) flushSync(dismiss);
        },
        { capture: true, signal }
      );
    }

    // Some versions of Safari on iOS do not close it on a press outside, nor do browsers without popovers.
    document.addEventListener(
      'pointerdown',
      ({ target }) => {
        isPressOutside = !isInside(target);
      },
      { capture: true, signal }
    );
    document.addEventListener(
      'pointerup',
      ({ target }) => {
        const isDismissal = isPressOutside && !isInside(target);
        pressCheck = setTimeout(() => {
          if (isDismissal && isPressOutside && isShown(surface)) dismiss();
          isPressOutside = false;
        });
      },
      { capture: true, signal }
    );
    document.addEventListener('pointercancel', () => (isPressOutside = false), { capture: true, signal });

    for (const element of [surface, trigger]) {
      element.addEventListener(
        'focusout',
        ({ relatedTarget }) => {
          // A press outside also moves the focus, and has its own reason.
          if (!isPressOutside && relatedTarget && !isInside(relatedTarget)) latest.current.onFocusOut();
        },
        { signal }
      );
      if (!hasPopover) {
        element.addEventListener(
          'keydown',
          (event) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            event.preventDefault();
            dismiss();
          },
          { signal }
        );
      }
    }

    const hide = showAnchored(surface, trigger);
    if (isShown(surface)) {
      hasGivenUp.current = false;
      latest.current.onShow();
    } else if (!hasGivenUp.current) {
      // The browser refused to show it. The same as a native close, once the current one is over. Only one
      // time in a row, for a parent that refuses to close a popup that can never show.
      failureCheck = setTimeout(() => {
        hasGivenUp.current = true;
        dismiss();
      });
    }
    setPopupShown(isShown(surface));

    return () => {
      listeners.abort();
      clearTimeout(pressCheck);
      clearTimeout(failureCheck);
      const { activeElement } = document;
      const mustReturnFocus = surface.contains(activeElement) || (hadFocus && activeElement === document.body);
      hide();
      if (mustReturnFocus) trigger.focus({ preventScroll: true });
    };
  }, [surfaceRef, triggerRef, latest, nativeCloses]);

  return isPopupShown;
}
