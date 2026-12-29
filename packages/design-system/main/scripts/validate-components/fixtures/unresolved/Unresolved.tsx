import type { MissingProps } from './missing'; // expect: UNRESOLVED_IMPORT ./missing

/** Accessibility contract: adds no role or keyboard behavior. */
export const Unresolved = (_props: MissingProps) => <i />;
