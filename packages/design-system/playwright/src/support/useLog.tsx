import { useState } from 'react';

/** Collects the calls of `onOpenChange` and shows them. */
export function useLog() {
  const [entries, setEntries] = useState<string[]>([]);
  return {
    write: (entry: string) => setEntries((current) => [...current, entry]),
    add: (open: boolean, reason: string) =>
      setEntries((current) => [...current, `${open ? 'open' : 'close'}:${reason}`]),
    output: <output data-testid="log">{entries.join(' ')}</output>,
  };
}
