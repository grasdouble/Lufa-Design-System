/** Helpers shared by the harnesses of the overlay components. */

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';

import { Strict } from './Strict';

/** Runs its content in StrictMode, or not. */
export const MaybeStrict = ({ enabled, children }: { enabled: boolean; children: ReactNode }) =>
  enabled ? <Strict>{children}</Strict> : children;

/** Hydrates server markup in its own root and reports what React had to repair. */
export function Hydration({ serverHtml, children }: { serverHtml: string; children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const host = hostRef.current!;
    host.innerHTML = serverHtml;
    const root = hydrateRoot(host, children, {
      onRecoverableError: (error) =>
        setErrors((current) => [...current, error instanceof Error ? error.message : String(error)]),
    });
    return () => root.unmount();
  }, [serverHtml, children]);

  return (
    <div>
      <div ref={hostRef} />
      <output data-testid="hydration-errors">{errors.length === 0 ? 'none' : errors.join(' | ')}</output>
    </div>
  );
}
