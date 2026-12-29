import { forwardRef } from 'react';

/** Describes the component, not its accessibility. */
export const Missing = () => <div />; // expect: MISSING_A11Y_CONTRACT Missing

/** Accessibility contract: */
export const Empty = () => <div />; // expect: MISSING_A11Y_CONTRACT Empty

/** Accessibility contract: consumers must provide a visible label. */
export const Incomplete = () => <div />; // expect: INCOMPLETE_A11Y_CONTRACT keyboard interactions | INCOMPLETE_A11Y_CONTRACT ARIA role

/** Accessibility contract: exposes `role="status"`. */
export const NoKeyboard = forwardRef<HTMLDivElement>((_, ref) => <div ref={ref} />); // expect: INCOMPLETE_A11Y_CONTRACT keyboard interactions
