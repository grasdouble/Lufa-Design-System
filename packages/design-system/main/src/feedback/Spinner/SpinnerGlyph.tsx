import type { IconSize } from '../../utils/component-values';
import { Icon } from '../../content/Icon';
import styles from './Spinner.module.css';

/** Props for the internal `SpinnerGlyph` component. */
export type SpinnerGlyphProps = {
  /** Visual size. */
  size: IconSize;
};

/**
 * Turning icon shared by `Spinner` and the loading state of `Button`. Not exported from the package.
 *
 * Accessibility contract: decorative, hidden from assistive technology with `aria-hidden`. It has
 * no role and no keyboard behavior. With reduced motion it does not turn.
 */
export const SpinnerGlyph = ({ size }: SpinnerGlyphProps) => (
  <Icon name="loader" size={size} className={styles.glyph} />
);
SpinnerGlyph.displayName = 'SpinnerGlyph';
