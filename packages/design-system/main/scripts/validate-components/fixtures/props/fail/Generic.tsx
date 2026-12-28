import type { ComponentPropsWithoutRef, ElementType, ForwardedRef, ReactElement } from 'react';
import { forwardRef } from 'react';

// The old regex did not match a type with parameters.
export type GenericProps<T extends ElementType = 'div'> = {
  as?: T; // expect: MISSING_PROP_DESCRIPTION as
  /** Documented prop. */
  documented?: string;
  required: string; // expect: MISSING_PROP_DESCRIPTION required
} & Omit<ComponentPropsWithoutRef<T>, 'as'>;

const GenericImpl = <T extends ElementType = 'div'>(props: GenericProps<T>, ref: ForwardedRef<Element>) => (
  <div ref={ref as never}>{props.required}</div>
);

/** Accessibility contract: adds no role or keyboard behavior. */
export const Generic = forwardRef(GenericImpl) as <T extends ElementType = 'div'>(
  props: GenericProps<T> & {
    localRef?: string; // expect: MISSING_PROP_DESCRIPTION localRef
  }
) => ReactElement;
