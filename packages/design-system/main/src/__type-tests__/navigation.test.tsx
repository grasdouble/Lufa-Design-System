/**
 * Type Tests for the navigation components
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef, useRef } from 'react';

import type { BreadcrumbItemProps, PaginationProps } from '../navigation';
import { Breadcrumb, BreadcrumbItem, Pagination, Tab, TabList, TabPanel, Tabs } from '../navigation';

const RouterLink = forwardRef<HTMLAnchorElement, Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { to: string }>(
  ({ to, ...props }, ref) => <a ref={ref} {...props} href={to} />
);
RouterLink.displayName = 'RouterLink';

export function BreadcrumbTests({ optional }: { optional?: string }) {
  const navRef = useRef<HTMLElement>(null);
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  <Breadcrumb ref={navRef} aria-label="Fil d’Ariane" id="trail">
    <BreadcrumbItem ref={anchorRef} href="/" onClick={(event) => event.currentTarget.href}>
      Home
    </BreadcrumbItem>
    <BreadcrumbItem as={RouterLink} ref={anchorRef} to="/invoices" hidden>
      Invoices
    </BreadcrumbItem>
    <BreadcrumbItem current>Invoice 42</BreadcrumbItem>
  </Breadcrumb>;
  ({ to: '/', children: 'Home' }) satisfies BreadcrumbItemProps<typeof RouterLink>;

  // @ts-expect-error A breadcrumb needs items.
  <Breadcrumb />;
  // @ts-expect-error An item needs a text.
  <BreadcrumbItem href="/" />;
  // @ts-expect-error The text could be undefined.
  <BreadcrumbItem href="/">{optional}</BreadcrumbItem>;
  // @ts-expect-error `current` sets it.
  <BreadcrumbItem href="/" aria-current="page">
    Home
  </BreadcrumbItem>;
  // @ts-expect-error The router link needs its destination.
  <BreadcrumbItem as={RouterLink}>Home</BreadcrumbItem>;
  // @ts-expect-error The ref follows `as`.
  <BreadcrumbItem ref={buttonRef} href="/">
    Home
  </BreadcrumbItem>;
}

export function PaginationTests({ setPage }: { setPage: (page: number) => void }) {
  const navRef = useRef<HTMLElement>(null);

  <Pagination ref={navRef} page={1} pageCount={3} onPageChange={setPage} size="sm" id="pages" />;
  <Pagination
    page={1}
    pageCount={3}
    onPageChange={(page) => page.toFixed()}
    aria-label="Pages"
    previousLabel="Back"
    nextLabel="Forward"
    formatPage={(page) => page.toFixed()}
    getPageLabel={(page) => `Page ${page.toFixed()}`}
  />;
  <Pagination page={1} pageCount={3} getLinkProps={(page) => ({ href: `?page=${page}`, rel: 'nofollow' })} />;
  <Pagination page={1} pageCount={3} linkAs={RouterLink} getLinkProps={(page) => ({ to: `?page=${page}` })} />;
  ({
    page: 1,
    pageCount: 3,
    linkAs: RouterLink,
    getLinkProps: (page) => ({ to: `?page=${page}` }),
  }) satisfies PaginationProps<typeof RouterLink>;

  // @ts-expect-error The parent holds the page.
  <Pagination pageCount={3} onPageChange={setPage} />;
  // @ts-expect-error Pages are either buttons or links.
  <Pagination page={1} pageCount={3} />;
  // @ts-expect-error Pages are either buttons or links.
  <Pagination page={1} pageCount={3} onPageChange={setPage} getLinkProps={() => ({ href: '/' })} />;
  // @ts-expect-error `linkAs` needs the props of each link.
  <Pagination page={1} pageCount={3} linkAs={RouterLink} onPageChange={setPage} />;
  // @ts-expect-error The props of each link follow `linkAs`.
  <Pagination page={1} pageCount={3} linkAs={RouterLink} getLinkProps={(page) => ({ href: `?page=${page}` })} />;
  // @ts-expect-error `getPageLabel` names each link.
  <Pagination page={1} pageCount={3} getLinkProps={() => ({ href: '/', 'aria-label': 'Page' })} />;
  // @ts-expect-error `page` marks the current link.
  <Pagination page={1} pageCount={3} getLinkProps={() => ({ href: '/', 'aria-current': 'page' })} />;
  // @ts-expect-error The links have the styles of the component.
  <Pagination page={1} pageCount={3} getLinkProps={() => ({ href: '/', className: 'link' })} />;
  // @ts-expect-error `formatPage` gives the text of each link.
  <Pagination page={1} pageCount={3} getLinkProps={() => ({ href: '/', children: 'Page' })} />;
  // @ts-expect-error The pages are its only content.
  <Pagination page={1} pageCount={3} onPageChange={setPage}>
    1
  </Pagination>;
}

export function TabsTests({ optional, setValue }: { optional?: string; setValue: (value: string) => void }) {
  const divRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const list = (
    <TabList ref={divRef} aria-label="Account">
      <Tab ref={buttonRef} value="a" disabled onClick={(event) => event.currentTarget.form}>
        A
      </Tab>
    </TabList>
  );

  <Tabs ref={divRef} defaultValue="a" onValueChange={setValue} activation="manual" size="lg" dir="rtl">
    {list}
    <TabPanel ref={divRef} value="a" tabIndex={-1}>
      Content
    </TabPanel>
  </Tabs>;
  <Tabs value="a" onValueChange={(value) => value.length}>
    {list}
  </Tabs>;
  <TabList aria-labelledby="title">{list}</TabList>;

  // @ts-expect-error A tab is always selected at first.
  <Tabs>{list}</Tabs>;
  // @ts-expect-error The value could be undefined.
  <Tabs defaultValue={optional}>{list}</Tabs>;
  // @ts-expect-error Either the parent or the component holds the value.
  <Tabs value="a" defaultValue="a">
    {list}
  </Tabs>;
  // @ts-expect-error A list of tabs needs a name.
  <TabList>{list}</TabList>;
  // @ts-expect-error One name is enough.
  <TabList aria-label="Account" aria-labelledby="title">
    {list}
  </TabList>;
  // @ts-expect-error A tab needs a value.
  <Tab>A</Tab>;
  // @ts-expect-error A tab needs a text.
  <Tab value="a" />;
  // @ts-expect-error The list moves the tab stop.
  <Tab value="a" tabIndex={0}>
    A
  </Tab>;
  // @ts-expect-error The id links the tab to its panel.
  <Tab value="a" id="tab">
    A
  </Tab>;
  // @ts-expect-error The tab names its panel.
  <TabPanel value="a" aria-label="Panel">
    Content
  </TabPanel>;
  // @ts-expect-error A panel needs a value.
  <TabPanel>Content</TabPanel>;
}
