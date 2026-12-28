import type { ComponentPropsWithoutRef } from 'react';

import type { SharedProps } from './shared';

export type IntersectedProps = Omit<ComponentPropsWithoutRef<'div'>, 'color'> &
  Omit<SharedProps, 'tone'> & {
    /** The old regex stopped at the first closing brace, which is on the next line. */
    items: { id: string }[];
    afterNestedType: number; // expect: MISSING_PROP_DESCRIPTION afterNestedType
    onPick(id: string): void; // expect: MISSING_PROP_DESCRIPTION onPick
    'data-kind'?: string; // expect: MISSING_PROP_DESCRIPTION data-kind
    /** @default 'md' */
    tagOnly?: string; // expect: MISSING_PROP_DESCRIPTION tagOnly
    // A line comment is not a description.
    lineComment?: string; // expect: MISSING_PROP_DESCRIPTION lineComment
  };

/** Accessibility contract: adds no role or keyboard behavior. */
export const Intersected = ({ items }: IntersectedProps) => <div>{items.length}</div>;
