export type InlineProps = {
  /** Width divided by height, for example `16px` by `9px`. */
  ratio: number;
};

/**
 * Accessibility contract: adds no role or keyboard behavior.
 *
 * @example
 * <Inline style={{ color: '#fff' }} />
 */
export const Inline = ({ ratio }: InlineProps) => (
  <div
    className="red"
    style={{
      width: '100%',
      margin: 0,
      zIndex: 2,
      paddingTop: `${100 / ratio}%`,
      gap: 'var(--lufa-semantic-ui-spacing-compact)',
    }}
  >
    Costs 10px
  </div>
);
