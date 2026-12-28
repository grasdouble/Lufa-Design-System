import type { ComponentPropsWithoutRef, MouseEventHandler } from 'react';
import { forwardRef, useId, useMemo } from 'react';

import { useCount } from './client';

/** A type names a handler, and creates none. */
export type Handlers = { onClick?: MouseEventHandler };

export const inert = { onClick: undefined };

/** React has these hooks on the server too, and the handler belongs to the caller. */
export const renderButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'>>(
  ({ onClick, ...props }, ref) => {
    const id = useId();
    const label = useMemo(() => `Button ${id}`, [id]);
    return <button type="button" aria-label={label} {...props} onClick={onClick} ref={ref} />;
  }
);
renderButton.displayName = 'renderButton';

/** Named, not called. */
export const hooks = { useCount };
