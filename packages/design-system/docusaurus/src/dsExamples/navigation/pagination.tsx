import { useState } from 'react';

import { Pagination, Stack, Text } from '@grasdouble/lufa_design-system';

const PAGE_SIZE = 10;
const PAGE_COUNT = 12;
const ITEM_COUNT = 120;

function describeRange(page: number) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, ITEM_COUNT);
  return `Showing invoices ${first} to ${last} of ${ITEM_COUNT}`;
}

/**
 * Pages are buttons. Each click changes the page held in state, and the text below follows it.
 */
export function LiveDemo() {
  const [page, setPage] = useState(1);
  return (
    <Stack spacing="compact">
      <Text>{describeRange(page)}</Text>
      <Pagination page={page} pageCount={PAGE_COUNT} onPageChange={setPage} />
    </Stack>
  );
}

/**
 * Pages are links. Each link has a real `href`; a plain click is intercepted to change the page in state.
 * Modified clicks keep the browser's behaviour, such as opening the page in a new tab.
 */
export function LinksDemo() {
  const [page, setPage] = useState(1);
  return (
    <Stack spacing="compact">
      <Text>{describeRange(page)}</Text>
      <Pagination
        page={page}
        pageCount={PAGE_COUNT}
        getLinkProps={(target) => ({
          href: `?page=${target}`,
          onClick: (event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            setPage(target);
          },
        })}
      />
    </Stack>
  );
}
