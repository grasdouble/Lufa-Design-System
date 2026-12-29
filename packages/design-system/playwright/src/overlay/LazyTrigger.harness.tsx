import type { ReactElement } from 'react';
import { lazy, Suspense } from 'react';

import { Button, DropdownMenu, DropdownMenuItem, Modal, Popover, Tooltip } from '@grasdouble/lufa_design-system';

/** An element as React gives it to a client component when a server component wrote it and it is not there yet. */
const createLazyElement = (element: ReactElement) =>
  lazy(() => Promise.resolve({ default: element as never })) as unknown as ReactElement;

const TRIGGERS = {
  Modal: createLazyElement(<Button>Open</Button>),
  Popover: createLazyElement(<Button>Open</Button>),
  DropdownMenu: createLazyElement(<Button>Open</Button>),
  Tooltip: createLazyElement(<Button>Open</Button>),
};

/** An overlay whose trigger comes from a React Server Component. */
export const LazyTrigger = ({ overlay }: { overlay: keyof typeof TRIGGERS }) => {
  const trigger = TRIGGERS[overlay];
  return (
    <main>
      <Suspense fallback="Loading">
        {overlay === 'Modal' && (
          <Modal trigger={trigger} title="Content">
            Text
          </Modal>
        )}
        {overlay === 'Popover' && (
          <Popover trigger={trigger} aria-label="Content">
            Text
          </Popover>
        )}
        {overlay === 'DropdownMenu' && (
          <DropdownMenu trigger={trigger}>
            <DropdownMenuItem>Text</DropdownMenuItem>
          </DropdownMenu>
        )}
        {overlay === 'Tooltip' && <Tooltip trigger={trigger}>Text</Tooltip>}
      </Suspense>
    </main>
  );
};
