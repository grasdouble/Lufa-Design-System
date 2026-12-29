'use client';

import { createContext, useContext } from 'react';

import { useIsClient } from '../../hooks/useIsClient';

/**
 * False inside an overlay that is not shown yet. React runs the effects of a nested overlay before
 * those of its parent, which would then cover or close it, so the nested one waits.
 */
export const ParentShownContext = createContext(true);

/** Whether an open overlay can be shown: not on the server, nor before the overlay that holds it. */
export function useCanShow(): boolean {
  const isClient = useIsClient();
  const isParentShown = useContext(ParentShownContext);
  return isClient && isParentShown;
}
