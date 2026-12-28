/**
 * Test harness components for useScrollSpy spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { CSSProperties } from 'react';
import { useState } from 'react';

import { useScrollSpy } from '@grasdouble/lufa_design-system';

const SECTION_IDS = ['section-a', 'section-b', 'section-c'] as const;

const sectionStyle: CSSProperties = {
  height: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

/**
 * Full harness with three tall sections and click-to-scrollTo buttons.
 * Uses `rootMargin` shrunk to 10% so IntersectionObserver fires reliably.
 */
export function ScrollSpyHarness({
  onScroll,
  scrollDuration,
}: {
  onScroll?: (el: HTMLElement) => void;
  scrollDuration?: number;
}) {
  const { activeId, scrollTo } = useScrollSpy({
    ids: SECTION_IDS,
    rootMargin: '-10% 0px -10% 0px',
    onScroll,
    scrollDuration,
  });

  return (
    <div>
      <div data-testid="active">{activeId}</div>
      <button data-testid="scroll-to-b" onClick={() => scrollTo('section-b')}>
        Go to B
      </button>
      <button data-testid="scroll-to-c" onClick={() => scrollTo('section-c')}>
        Go to C
      </button>
      {SECTION_IDS.map((id) => (
        <section key={id} id={id} data-testid={id} style={sectionStyle}>
          {id}
        </section>
      ))}
    </div>
  );
}

/**
 * Harness whose observed ids and mounted sections change independently.
 */
export function ChangingSectionsHarness({ ids, mounted }: { ids: string[]; mounted: string[] }) {
  const { activeId } = useScrollSpy({ ids });

  return (
    <div>
      <div data-testid="active">{activeId}</div>
      {mounted.map((id) => (
        <section key={id} id={id} style={sectionStyle}>
          {id}
        </section>
      ))}
    </div>
  );
}

/**
 * Harness whose last section is too short to reach the active zone, with custom or built-in scrolling.
 */
export function ShortLastSectionHarness({ customScroll }: { customScroll: boolean }) {
  const { activeId, scrollTo } = useScrollSpy({
    ids: ['intro', 'details', 'contact'],
    onScroll: customScroll ? (element) => element.scrollIntoView() : undefined,
    scrollDuration: 300,
  });

  return (
    <div>
      <output data-testid="active" style={{ position: 'fixed' }}>
        {activeId}
      </output>
      <button style={{ position: 'fixed', top: '40px' }} onClick={() => scrollTo('contact')}>
        Contact
      </button>
      <section id="intro" style={sectionStyle} />
      <section id="details" style={sectionStyle} />
      <section id="contact" style={{ height: '100px' }} />
    </div>
  );
}

/** Mounts a section on its own, without rendering the component that uses the hook. */
function LateSection() {
  const [shown, setShown] = useState(false);
  return shown ? (
    <section id="late" style={sectionStyle} />
  ) : (
    <button type="button" onClick={() => setShown(true)}>
      Load
    </button>
  );
}

export function LateSectionHarness() {
  const { activeId } = useScrollSpy({ ids: ['intro', 'late'] });

  return (
    <div>
      <div data-testid="active">{activeId}</div>
      <section id="intro" style={sectionStyle} />
      <LateSection />
    </div>
  );
}

/**
 * Minimal harness with a button targeting a non-existent element id.
 */
export function MinimalHarness({ onScroll }: { onScroll?: (el: HTMLElement) => void }) {
  const { activeId, scrollTo } = useScrollSpy({ ids: SECTION_IDS, onScroll });

  return (
    <div>
      <div data-testid="active">{activeId}</div>
      <button data-testid="go-b" onClick={() => scrollTo('section-b')}>
        Go to B
      </button>
      <button data-testid="go-missing" onClick={() => scrollTo('does-not-exist')}>
        Go to missing
      </button>
      {SECTION_IDS.map((id) => (
        <section key={id} id={id} style={{ height: '100vh' }}>
          {id}
        </section>
      ))}
    </div>
  );
}

/**
 * Harness that exposes a `[data-testid="called-id"]` div which is
 * populated with the target element's id by the `onScroll` callback.
 * Used to verify that `onScroll` receives the correct HTMLElement.
 */
export function OnScrollTrackerHarness() {
  const { activeId, scrollTo } = useScrollSpy({
    ids: SECTION_IDS,
    onScroll: (el) => {
      const marker = document.querySelector<HTMLElement>('[data-testid="called-id"]');
      if (marker) marker.textContent = el.id;
    },
  });

  return (
    <div>
      <div data-testid="active">{activeId}</div>
      <div data-testid="called-id" />
      <button data-testid="go-b" onClick={() => scrollTo('section-b')}>
        Go to B
      </button>
      {SECTION_IDS.map((id) => (
        <section key={id} id={id} style={{ height: '100vh' }}>
          {id}
        </section>
      ))}
    </div>
  );
}

/**
 * Harness that provides an `onScroll` that intentionally does NOT
 * touch `window.scrollY`, used to assert the built-in RAF animation
 * is bypassed.
 */
export function NoOpScrollHarness() {
  const { activeId, scrollTo } = useScrollSpy({
    ids: SECTION_IDS,

    onScroll: (_el) => {
      // intentionally no-op — window.scrollY must not change
    },
  });

  return (
    <div>
      <div data-testid="active">{activeId}</div>
      <button data-testid="go-b" onClick={() => scrollTo('section-b')}>
        Go to B
      </button>
      {SECTION_IDS.map((id) => (
        <section key={id} id={id} style={{ height: '100vh' }}>
          {id}
        </section>
      ))}
    </div>
  );
}
