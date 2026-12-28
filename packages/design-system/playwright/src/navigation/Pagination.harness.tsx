/**
 * Test harness components for the Pagination spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { PaginationProps } from '@grasdouble/lufa_design-system';
import { Pagination } from '@grasdouble/lufa_design-system';

import { Hydration, MaybeStrict } from '../support/overlay.harness';
import { RouterLink } from '../support/RouterLink';
import { useLog } from '../support/useLog';

type PagesProps = { initialPage?: number; pageCount?: number };

/** Buttons, with the page in a state. Every request is logged. */
export function ButtonPagesHarness({
  strict = false,
  initialPage = 1,
  pageCount = 20,
}: { strict?: boolean } & PagesProps) {
  const log = useLog();
  const [page, setPage] = useState(initialPage);
  return (
    <div>
      <MaybeStrict enabled={strict}>
        <Pagination
          page={page}
          pageCount={pageCount}
          onPageChange={(next) => {
            log.write(String(next));
            setPage(next);
          }}
        />
      </MaybeStrict>
      {log.output}
    </div>
  );
}

const subscribeToHash = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};
const readHash = () => window.location.hash;

/** Links, with the page in the URL, as with a router. The pages asked for a link are listed. */
export function LinkPagesHarness({
  router = false,
  strict = false,
  initialPage = 1,
  pageCount = 20,
}: { router?: boolean; strict?: boolean } & PagesProps) {
  const hash = useSyncExternalStore(subscribeToHash, readHash);
  const page = Number(/page-(\d+)$/.exec(hash)?.[1] ?? initialPage);
  const asked = useRef(new Set<number>());
  const [report, setReport] = useState('');
  const ask = (target: number) => {
    asked.current.add(target);
    return `#page-${target}`;
  };
  return (
    <div>
      <MaybeStrict enabled={strict}>
        {router ? (
          <Pagination
            page={page}
            pageCount={pageCount}
            linkAs={RouterLink}
            getLinkProps={(target) => ({ to: ask(target) })}
          />
        ) : (
          <Pagination page={page} pageCount={pageCount} getLinkProps={(target) => ({ href: ask(target) })} />
        )}
      </MaybeStrict>
      <button type="button" onClick={() => setReport([...asked.current].sort((a, b) => a - b).join(' ') || 'none')}>
        Report
      </button>
      <output data-testid="asked">{report}</output>
    </div>
  );
}

type FocusHarnessProps = {
  router: boolean;
  strict: boolean;
  initialPage?: number;
  /** Time before the page changes, as when the results take time to load. */
  delay?: number;
  /** How the title of the results takes the focus, if it does. */
  results?: 'effect' | 'layout effect';
};

/** The page of the URL, some time after it changes. */
function useLoadedPage(initialPage: number, delay: number) {
  const [page, setPage] = useState(initialPage);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const load = () => {
      const next = Number(/page-(\d+)$/.exec(window.location.hash)?.[1] ?? initialPage);
      clearTimeout(timer);
      if (delay === 0) setPage(next);
      else timer = setTimeout(() => setPage(next), delay);
    };
    window.addEventListener('hashchange', load);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('hashchange', load);
    };
  }, [initialPage, delay]);
  return page;
}

/** Takes the focus when its page changes. Its effects run between those of the paginations around it. */
function ResultsTitle({ page, results }: { page: number } & Pick<FocusHarnessProps, 'results'>) {
  const title = useRef<HTMLHeadingElement>(null);
  const shownPage = useRef(page);
  const focusOnChange = (kind: FocusHarnessProps['results']) => {
    if (results !== kind || shownPage.current === page) return;
    shownPage.current = page;
    title.current?.focus();
  };
  useLayoutEffect(() => focusOnChange('layout effect'));
  useEffect(() => focusOnChange('effect'));
  return (
    <h2 ref={title} tabIndex={-1}>
      Results
    </h2>
  );
}

/** Results of three pages, with a pagination above and one below. */
function Results({ router, initialPage = 2, delay = 0, results }: Omit<FocusHarnessProps, 'strict'>) {
  const page = useLoadedPage(initialPage, delay);
  const pagination = (name: string) =>
    router ? (
      <Pagination
        aria-label={name}
        page={page}
        pageCount={3}
        linkAs={RouterLink}
        getLinkProps={(target) => ({ to: `#page-${target}` })}
      />
    ) : (
      <Pagination
        aria-label={name}
        page={page}
        pageCount={3}
        getLinkProps={(target) => ({ href: `#page-${target}` })}
      />
    );
  return (
    <div>
      <button type="button">Before</button>
      {pagination('Top')}
      <ResultsTitle page={page} results={results} />
      {pagination('Bottom')}
      <button type="button">After</button>
    </div>
  );
}

export const FocusHarness = ({ strict, ...props }: FocusHarnessProps) => (
  <MaybeStrict enabled={strict}>
    <Results {...props} />
  </MaybeStrict>
);

const DIGITS = new Intl.NumberFormat('ar-EG');

/** Every string replaced, with Arabic digits. */
export const TranslatedHarness = () => (
  <Pagination
    dir="rtl"
    page={5}
    pageCount={20}
    onPageChange={() => undefined}
    aria-label="ترقيم الصفحات"
    previousLabel="السابق"
    nextLabel="التالي"
    formatPage={(page) => DIGITS.format(page)}
    getPageLabel={(page) => `صفحة ${DIGITS.format(page)}`}
  />
);

/** Only the digits replaced: the default label follows. */
export const FormattedHarness = () => (
  <Pagination page={1} pageCount={3} onPageChange={() => undefined} formatPage={(page) => `0${page}`} />
);

/** Reports the element of the ref, and shows where the other props go. */
export function PaginationPropsHarness() {
  const ref = useRef<HTMLElement>(null);
  const [tag, setTag] = useState('');
  return (
    <div>
      <Pagination ref={ref} id="pages" className="consumer" page={1} pageCount={3} onPageChange={() => undefined} />
      <button type="button" onClick={() => setTag(ref.current?.id ?? 'nothing')}>
        Read ref
      </button>
      <output data-testid="ref">{tag}</output>
    </div>
  );
}

/** At the last page, where a step leads nowhere. */
export const PaginationHydrationHarness = ({ serverHtml }: { serverHtml: string }) => (
  <Hydration serverHtml={serverHtml}>
    <Pagination page={20} pageCount={20} getLinkProps={(page) => ({ href: `?page=${page}` })} />
  </Hydration>
);

const noop = () => undefined;

/** Both directions, named by them. */
export const DirectionsHarness = () => (
  <div>
    <Pagination aria-label="ltr" page={2} pageCount={3} onPageChange={noop} />
    <div dir="rtl">
      <Pagination aria-label="rtl" page={2} pageCount={3} onPageChange={noop} />
    </div>
  </div>
);

/** Page numbers of one and four digits, as buttons or links. */
export const SizedHarness = ({ size, links }: { size: PaginationProps['size']; links: boolean }) =>
  links ? (
    <Pagination size={size} page={2} pageCount={1200} getLinkProps={(page) => ({ href: `#${page}` })} />
  ) : (
    <Pagination size={size} page={2} pageCount={1200} onPageChange={noop} />
  );

/** Every variant, for the screenshot. */
export const PaginationVariantsHarness = () => (
  <div
    style={{
      display: 'grid',
      gap: '24px',
      padding: '32px',
      width: '640px',
      backgroundColor: 'var(--lufa-semantic-ui-background-page)',
    }}
  >
    <Pagination aria-label="Small" size="sm" page={1} pageCount={20} onPageChange={noop} />
    <Pagination aria-label="Medium" page={10} pageCount={20} onPageChange={noop} />
    <Pagination aria-label="Large" size="lg" page={20} pageCount={20} onPageChange={noop} />
    <Pagination aria-label="Large numbers" page={1234} pageCount={5678} onPageChange={noop} />
    <Pagination aria-label="Links" page={1} pageCount={4} getLinkProps={(page) => ({ href: `#${page}` })} />
    <Pagination aria-label="Right to left" dir="rtl" page={2} pageCount={9} onPageChange={noop} />
    <div style={{ width: '280px' }}>
      <Pagination aria-label="Narrow" page={10} pageCount={20} onPageChange={noop} />
    </div>
  </div>
);
