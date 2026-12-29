/**
 * Test harness components for the Spinner spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useEffect, useRef, useState } from 'react';

import { Spinner } from '@grasdouble/lufa_design-system';

/** Records the text of the status region when it enters the document, then every later text. */
export function SpinnerStatusHarness() {
  const host = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [label, setLabel] = useState('Loading results');
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    const observer = new MutationObserver((records) => {
      const region = host.current!.querySelector('[role="status"]')!;
      setLog((entries) => [
        ...entries,
        ...records.map(({ addedNodes }) => ([...addedNodes].includes(region) ? 'region added' : 'region changed')),
      ]);
    });
    observer.observe(host.current!, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <button type="button" onClick={() => setMounted(true)}>
        Load
      </button>
      <button type="button" onClick={() => setLabel('Loading more results')}>
        Load more
      </button>
      <div ref={host}>{mounted && <Spinner label={label} />}</div>
      <output data-testid="log">{log.join(', ')}</output>
    </div>
  );
}
