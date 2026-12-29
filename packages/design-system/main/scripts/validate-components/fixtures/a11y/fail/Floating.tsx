/**
 * Accessibility contract:
 * - Adds no role or keyboard behavior.
 */

/** Documents the constant, so the comment above is attached to nothing. */
const label = 'Floating';

/** Describes the component only. */
export const Floating = () => <i>{label}</i>; // expect: MISPLACED_A11Y_CONTRACT Floating
