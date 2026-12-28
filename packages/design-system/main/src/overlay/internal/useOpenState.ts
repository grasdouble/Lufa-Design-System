'use client';

import { useLayoutEffect, useReducer, useRef, useState } from 'react';

/** Open state shared by the overlays, controlled with `open` or uncontrolled with `defaultOpen`. */
export type OpenStateProps<Reason extends string> = {
  /** Open state, for a controlled overlay. Pair it with `onOpenChange`. */
  open?: boolean;

  /**
   * Initial open state of an uncontrolled overlay. It opens after hydration, never on the server.
   * @default false
   */
  defaultOpen?: boolean;

  /**
   * Called when the user asks to open or close the overlay, with what caused it.
   * A controlled overlay whose `open` does not change afterwards stays as it is.
   */
  onOpenChange?: (open: boolean, reason: Reason) => void;
};

/** Returns the current state, and a function that requests another one and ignores the current one. */
export function useOpenState<Reason extends string>({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
}: OpenStateProps<Reason>): [open: boolean, requestOpen: (open: boolean, reason: Reason) => void] {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [, render] = useReducer((count: number) => count + 1, 0);
  const open = controlledOpen ?? uncontrolledOpen;

  // React can render a move of the pointer after the next event, which must not see the state before it.
  const requested = useRef(open);
  useLayoutEffect(() => {
    requested.current = open;
  });

  return [
    open,
    (nextOpen, reason) => {
      if (nextOpen === requested.current) return;
      requested.current = nextOpen;
      // Also when the parent refuses the request, to take its answer into account.
      render();
      setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen, reason);
    },
  ];
}
