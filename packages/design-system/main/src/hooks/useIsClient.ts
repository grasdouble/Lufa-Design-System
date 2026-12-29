'use client';

import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

/**
 * False on the server and while hydrating, true for every other client render. Content rendered
 * only when it is true is absent from the server markup and from the first client render, which
 * therefore always match.
 *
 * Internal: not exported from the package.
 */
export const useIsClient = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );
