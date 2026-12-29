/**
 * Test harness components for the Portal spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useEffect, useRef, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';

import { Portal } from '@grasdouble/lufa_design-system';

/** Hydrates server markup in its own root and reports what React had to repair. */
export function PortalHydrationHarness({ serverHtml }: { serverHtml: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [nodeReused, setNodeReused] = useState<boolean>();

  useEffect(() => {
    const host = hostRef.current!;
    host.innerHTML = serverHtml;
    const serverNode = host.firstElementChild;

    const root = hydrateRoot(
      host,
      <div>
        <p>Before</p>
        <Portal>
          <div data-testid="overlay" ref={() => setNodeReused(host.firstElementChild === serverNode)}>
            Overlay
          </div>
        </Portal>
        <span>After</span>
      </div>,
      {
        onRecoverableError: (error) =>
          setErrors((current) => [...current, error instanceof Error ? error.message : String(error)]),
      }
    );
    return () => root.unmount();
  }, [serverHtml]);

  return (
    <div>
      <div ref={hostRef} />
      <output data-testid="hydration-errors">{errors.length === 0 ? 'none' : errors.join(' | ')}</output>
      <output data-testid="server-node-reused">
        {nodeReused === undefined ? 'pending' : nodeReused ? 'yes' : 'no'}
      </output>
    </div>
  );
}

/** Renders a portal into a dedicated container and can unmount it. */
export function PortalContainerHarness() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(true);

  return (
    <div>
      <button type="button" onClick={() => setOpen(false)}>
        Close
      </button>
      <div ref={setContainer} data-testid="container" />
      {open && container && (
        <Portal container={container}>
          <div data-testid="overlay">Overlay</div>
        </Portal>
      )}
    </div>
  );
}
