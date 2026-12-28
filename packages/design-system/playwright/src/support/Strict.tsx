import type { ReactNode } from 'react';
import { StrictMode, useEffect, useState } from 'react';

/**
 * StrictMode that repeats the effects of its content. React only does it for what mounts inside a
 * StrictMode already there, not for the first render of the tree that holds it.
 */
export function Strict({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return <StrictMode>{ready && children}</StrictMode>;
}
