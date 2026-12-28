'use client';

import type { RefCallback } from 'react';
import { useCallback, useRef } from 'react';

/**
 * Ref for a step that another element replaces when it leads nowhere. If the user follows the step and
 * still has the focus on it when the page changes, the new element receives the focus.
 *
 * React calls the cleanup before it removes the old element, and the callback before the effects of the
 * parents, which can then move the focus elsewhere.
 */
export function useKeptFocus(page: number): RefCallback<HTMLElement> {
  const followedFrom = useRef<number>(undefined);
  const hadFocus = useRef(false);

  // With the page, to forget at each change what the user followed before it.
  return useCallback(
    (element: HTMLElement) => {
      if (hadFocus.current && document.activeElement === document.body) element.focus({ preventScroll: true });
      hadFocus.current = false;

      const follow = () => {
        followedFrom.current = page;
      };
      element.addEventListener('click', follow);
      return () => {
        element.removeEventListener('click', follow);
        hadFocus.current = followedFrom.current === page && document.activeElement === element;
        followedFrom.current = undefined;
      };
    },
    [page]
  );
}
