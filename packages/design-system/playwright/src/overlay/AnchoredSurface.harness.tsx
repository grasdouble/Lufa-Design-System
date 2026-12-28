/**
 * Test harness components for the AnchoredSurface spec.
 * Defined here (not in the spec file) so Playwright CT can bundle them.
 */

import type { CSSProperties, ReactElement } from 'react';
import { useState } from 'react';

import { Button, DropdownMenu, DropdownMenuItem, Modal, Popover, Tooltip } from '@grasdouble/lufa_design-system';

export type Kind = 'Tooltip' | 'Popover' | 'DropdownMenu';
export type SurfaceProps = {
  kind: Kind;
  placement?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  /** Long content, which needs the whole maximum width and more than the height of a small viewport. */
  long?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
};

const LONG = 'A text that wraps on several lines when it reaches the maximum width. '.repeat(12);

/** One of the three components that place a surface next to a trigger. */
export function Surface({ kind, placement, align, long = false, ...state }: SurfaceProps) {
  const trigger = <Button>Trigger</Button>;
  if (kind === 'Tooltip') {
    return (
      <Tooltip trigger={trigger} placement={placement} {...state}>
        {long ? LONG : 'Short text'}
      </Tooltip>
    );
  }
  if (kind === 'Popover') {
    return (
      <Popover aria-label="Surface" trigger={trigger} placement={placement} align={align} {...state}>
        {long ? LONG : 'Short text'}
      </Popover>
    );
  }
  return (
    <DropdownMenu trigger={trigger} align={align === 'center' ? undefined : align} {...state}>
      {Array.from({ length: long ? 30 : 2 }, (_, index) => (
        <DropdownMenuItem key={index}>{`Item ${index + 1}`}</DropdownMenuItem>
      ))}
    </DropdownMenu>
  );
}

/** Puts the trigger anywhere in the viewport. */
export function PlacedHarness({
  style,
  dir,
  pageHeight = '100vh',
  ...props
}: SurfaceProps & { style?: CSSProperties; dir?: 'ltr' | 'rtl'; pageHeight?: string }) {
  return (
    <div style={{ height: pageHeight }} dir={dir}>
      <div style={{ position: 'fixed', ...style }}>
        <Surface {...props} />
      </div>
    </div>
  );
}

const wrappers = {
  'a Modal': (surface: ReactElement) => (
    <Modal defaultOpen title="Around">
      {surface}
    </Modal>
  ),
  'a clipped and transformed container': (surface: ReactElement) => (
    <div
      style={{
        width: '140px',
        height: '60px',
        margin: '200px',
        overflow: 'hidden',
        transform: 'translate(20px, 10px) rotate(0.001deg)',
        contain: 'paint',
      }}
    >
      {surface}
    </div>
  ),
  'a themed subtree': (surface: ReactElement) => (
    <div data-theme="" data-mode="high-contrast" style={{ margin: '200px' }} data-testid="subtree">
      {surface}
    </div>
  ),
} as const;
export type Place = keyof typeof wrappers;

export function InsideHarness({ place, ...props }: SurfaceProps & { place: Place }) {
  return <div>{wrappers[place](<Surface {...props} />)}</div>;
}

/** The trigger scrolls in a container; the surface has to follow it. */
export function ScrollingHarness(props: SurfaceProps) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <div data-testid="scroller" style={{ height: '300px', marginTop: '200px', overflow: 'auto' }}>
        <div style={{ height: '900px', padding: '150px 40px' }}>
          <Surface {...props} open={open} />
        </div>
      </div>
      <button type="button" onClick={() => setOpen(false)}>
        Hide
      </button>
    </div>
  );
}

export type ScrolledPosition = 'static' | 'fixed' | 'sticky' | 'nested';

/** A long page whose trigger is in the flow, stays in place when the page scrolls, or is in a popover. */
export function PageScrollHarness({ position, ...props }: SurfaceProps & { position: ScrolledPosition }) {
  const surface = <Surface {...props} />;
  return (
    <div style={{ height: '3000px', paddingTop: position === 'static' || position === 'nested' ? '400px' : 0 }}>
      {position === 'nested' ? (
        <Popover defaultOpen aria-label="Outer" trigger={<Button>Outer</Button>}>
          {surface}
        </Popover>
      ) : (
        <div style={{ position, top: '200px', zIndex: 1 }}>{surface}</div>
      )}
    </div>
  );
}
