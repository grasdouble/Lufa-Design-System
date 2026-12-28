/** Accessibility contract: adds no role or keyboard behavior. */
export type MisplacedProps = {
  /** Documented prop. */
  label: string;
};

export const Misplaced = ({ label }: MisplacedProps) => <i>{label}</i>; // expect: MISPLACED_A11Y_CONTRACT Misplaced
