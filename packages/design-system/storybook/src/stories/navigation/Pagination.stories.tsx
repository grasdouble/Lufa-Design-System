import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Pagination } from '@grasdouble/lufa_design-system';

/**
 * Pagination Component - Moves through the pages of a list
 *
 * Pages are buttons with `onPageChange`, and links with `getLinkProps`. The previous and next steps
 * are unavailable at the first and last page.
 *
 * ## Features
 * - Seven pages or fewer are all shown; more pages show the first, the last, and the pages around the current one
 * - `getPageLabel` must contain the visible text
 * - `aria-label`, `previousLabel` and `nextLabel` are to be translated
 * - `getLinkProps` is a function, so it cannot come from a React Server Component
 */
const meta = {
  title: '9. Navigation/Pagination',
  component: Pagination,
  parameters: { layout: 'padded' },
  args: {
    page: 1,
    pageCount: 20,
    getLinkProps: (target) => ({ href: `?page=${target}` }),
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

function ButtonPagination({ pageCount }: { pageCount: number }) {
  const [page, setPage] = useState(1);
  return <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />;
}

function LinkPagination({ pageCount }: { pageCount: number }) {
  const [page, setPage] = useState(1);
  return (
    <Pagination
      page={page}
      pageCount={pageCount}
      getLinkProps={(target) => ({
        href: `?page=${target}`,
        onClick: (event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          setPage(target);
        },
      })}
    />
  );
}

export const Playground: Story = {};

export const Buttons: Story = {
  render: () => <ButtonPagination pageCount={20} />,
};

export const Links: Story = {
  render: () => <LinkPagination pageCount={20} />,
};

export const FewPages: Story = {
  args: { pageCount: 5 },
};

export const Small: Story = {
  args: { size: 'sm' },
};
