'use client';

import type { RefObject } from 'react';
import { useLayoutEffect, useState } from 'react';

/**
 * Keeps a closed overlay rendered until its exit animation ends. Without one, for instance with
 * reduced motion, the overlay goes away at once.
 *
 * Only the animations of the element itself count: its content may hold an endless one.
 */
export function usePresence(open: boolean, elementRef: RefObject<Element | null>): boolean {
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);

  useLayoutEffect(() => {
    if (open || !present) return undefined;
    let reopened = false;
    const animations = elementRef.current?.getAnimations() ?? [];
    void Promise.allSettled(animations.map(({ finished }) => finished)).then(() => {
      if (!reopened) setPresent(false);
    });
    return () => {
      reopened = true;
    };
  }, [open, present, elementRef]);

  return present;
}
