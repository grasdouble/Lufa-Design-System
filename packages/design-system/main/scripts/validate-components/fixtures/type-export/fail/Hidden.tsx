// expect-next: MISSING_TYPE_EXPORT HiddenProps
type HiddenProps = {
  /** Documented prop. */
  label: string;
};

/** Accessibility contract: adds no role or keyboard behavior. */
export const Hidden = ({ label }: HiddenProps) => <i>{label}</i>;
