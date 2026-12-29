import type { ReactNode } from 'react';
import { StrictMode, useLayoutEffect, useState } from 'react';

/**
 * StrictMode that repeats the effects of its content. React only does it for what mounts inside a
 * StrictMode already there, not for the first render of the tree that holds it.
 *
 * The content comes in the same task as the first render, so that it is there when `mount` returns.
 */
export function Strict({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the second render is the purpose of this component
  useLayoutEffect(() => setReady(true), []);
  return <StrictMode>{ready && children}</StrictMode>;
}
