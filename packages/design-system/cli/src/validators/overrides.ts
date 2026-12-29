/**
 * Finds theme declarations that have no effect, because the base token of the mode wins.
 */

import { readFileSync } from 'node:fs';

import type { BaseTokens } from '../utils/cascade.js';
import type { ThemeMode } from '../utils/parse-css.js';
import { cascadeTokens, loadBaseTokens } from '../utils/cascade.js';
import { parseThemeCSSContent } from '../utils/parse-css.js';

export type LostOverride = {
  mode: ThemeMode;
  token: string;
  line: number;
};

/** Tokens a theme declares for a mode while the base value still applies, with the declaration to look at. */
export function findLostOverrides(content: string, baseTokens: BaseTokens): LostOverride[] {
  return [...parseThemeCSSContent(content)].flatMap(([mode, properties]) => {
    const winners = cascadeTokens(baseTokens, mode, properties);
    const lost = new Map<string, LostOverride>();
    for (const { name, line } of properties) {
      if (!winners.get(name)?.fromTheme) lost.set(name, { mode, token: name, line });
    }
    return [...lost.values()];
  });
}

export function findLostOverridesInFile(themePath: string): LostOverride[] {
  return findLostOverrides(readFileSync(themePath, 'utf-8'), loadBaseTokens());
}
