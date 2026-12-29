import type { IconSize } from '../../utils/component-values';
import type { IconSource } from './Icon';
import { Icon } from './Icon';

/** Props for the internal `SourceIcon` component. */
export type SourceIconProps = {
  /** Name, or SVG element of the consumer. */
  source: IconSource;
  /** Visual size. */
  size: IconSize;
};

/**
 * Icon of a control, from the prop that takes its name or an element. Not exported from the package.
 *
 * Accessibility contract: decorative, hidden from assistive technology with `aria-hidden`: the control
 * has its own name. It has no role and no keyboard behavior.
 */
export const SourceIcon = ({ source, size }: SourceIconProps) =>
  typeof source === 'string' ? <Icon name={source} size={size} /> : <Icon size={size}>{source}</Icon>;
SourceIcon.displayName = 'SourceIcon';
