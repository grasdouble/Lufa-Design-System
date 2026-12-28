/**
 * Test harness components for the IconButton spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useRef, useState } from 'react';

import { IconButton } from '@grasdouble/lufa_design-system';

/** Reports the element that received a click, and the submissions of the surrounding form. */
export function IconButtonFormHarness({ type }: { type?: 'submit' }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [clicked, setClicked] = useState('nothing');
  const [submissions, setSubmissions] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmissions((count) => count + 1);
      }}
    >
      <IconButton
        ref={ref}
        icon="search"
        label="Search"
        type={type}
        onClick={(event) => setClicked(event.currentTarget === ref.current ? 'the ref element' : 'another element')}
      />
      <output data-testid="clicked">{clicked}</output>
      <output data-testid="submissions">{submissions}</output>
    </form>
  );
}
