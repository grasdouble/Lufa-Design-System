import type { MountResult } from '@playwright/experimental-ct-react';

import type { Declarations } from './styles';
import { token } from './styles';

type Locator = ReturnType<MountResult['locator']>;

export const SIZES = ['sm', 'md', 'lg'] as const;

/** The box, circle or track drawn next to the transparent native input. */
export const drawn = (input: Locator): Locator => input.locator('xpath=following-sibling::*[1]');

/** Width of the drawn part, by size. */
export const BOX_SIZES = {
  sm: token('component-shared-icon-size-xs'),
  md: token('component-shared-icon-size-sm'),
  lg: token('component-shared-icon-size-md'),
} as const;

const box = (background: string, borderColor: string, borderWidth = 'thin'): Declarations => ({
  'background-color': token(background),
  border: `${token(`semantic-ui-border-width-${borderWidth}`)} solid ${token(borderColor)}`,
});
const FILL = 'semantic-interactive-action-primary-default';
const SURFACE = 'semantic-ui-background-surface-default';

/** What a checkbox, a radio and a switch draw in each state. */
export const DRAWN = {
  off: box(SURFACE, 'semantic-interactive-border-default'),
  offHover: box(SURFACE, 'semantic-interactive-border-hover'),
  on: { ...box(FILL, FILL), color: token('semantic-ui-background-on-primary') },
  offInvalid: box(SURFACE, 'semantic-interactive-border-error', 'medium'),
  onInvalid: box(FILL, 'semantic-interactive-border-error', 'medium'),
  disabled: {
    ...box('semantic-interactive-background-disabled', 'semantic-interactive-border-disabled'),
    color: token('semantic-ui-text-tertiary'),
  },
} satisfies Record<string, Declarations>;

export const DISABLED_LABEL: Declarations = {
  color: token('semantic-ui-text-tertiary'),
  cursor: token('semantic-interactive-cursor-disabled'),
};

/** Distance between the centers of the native input, which takes the clicks, and the drawn part. */
export async function centerOffset(input: Locator): Promise<number> {
  const [target, part] = [(await input.boundingBox())!, (await drawn(input).boundingBox())!];
  return Math.hypot(
    target.x + target.width / 2 - (part.x + part.width / 2),
    target.y + target.height / 2 - (part.y + part.height / 2)
  );
}
