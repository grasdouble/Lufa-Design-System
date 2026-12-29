type VisibleProps = {
  /** Documented prop. */
  label: string;
};

/** Accessibility contract: adds no role or keyboard behavior. */
export const Visible = ({ label }: VisibleProps) => <i>{label}</i>;
export type { VisibleProps };
