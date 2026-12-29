/**
 * The CSS cascade between the design system base tokens and a theme, for one mode.
 */

import { readFileSync } from 'node:fs';

import type { CSSCustomProperty, ThemeMode } from './parse-css.js';
import { compareSpecificity, parseThemeCSSContent } from './parse-css.js';

export type TokenMap = Map<string, string>;
export type ModeTokenSources = Partial<Record<ThemeMode, TokenMap | CSSCustomProperty[]>>;
export type BaseTokens = TokenMap | ModeTokenSources;

/** The declaration that wins for a token, and whether it comes from the theme or from the base tokens. */
export type CascadedToken = CSSCustomProperty &
  Required<Pick<CSSCustomProperty, 'specificity' | 'sourceOrder'>> & {
    fromTheme: boolean;
  };

let baseTokensCache: ModeTokenSources | null = null;

/** Published base tokens, by mode. */
export function loadBaseTokens(): ModeTokenSources {
  if (!baseTokensCache) {
    const tokensPath = new URL(import.meta.resolve('@grasdouble/lufa_design-system-tokens/tokens.css'));
    baseTokensCache = Object.fromEntries(parseThemeCSSContent(readFileSync(tokensPath, 'utf-8')));
  }
  return baseTokensCache;
}

function candidateWins(existing: CascadedToken, candidate: CascadedToken): boolean {
  const important = existing.important ?? false;
  if (important !== (candidate.important ?? false)) return !important;

  const existingLayered = existing.layer !== undefined;
  const candidateLayered = candidate.layer !== undefined;
  if (existingLayered !== candidateLayered) {
    return important ? candidateLayered : !candidateLayered;
  }

  if (existingLayered && candidateLayered) {
    const existingLayer = existing.layer!;
    const candidateLayer = candidate.layer!;
    const sharedDepth = Math.min(existingLayer.length, candidateLayer.length);
    for (let index = 0; index < sharedDepth; index++) {
      if (existingLayer[index] !== candidateLayer[index]) {
        return important ? candidateLayer[index] < existingLayer[index] : candidateLayer[index] > existingLayer[index];
      }
    }
    if (existingLayer.length !== candidateLayer.length) {
      return important ? candidateLayer.length > existingLayer.length : candidateLayer.length < existingLayer.length;
    }
  }

  const specificityOrder = compareSpecificity(candidate.specificity, existing.specificity);
  if (specificityOrder !== 0) return specificityOrder > 0;
  return candidate.sourceOrder >= existing.sourceOrder;
}

function basePropertiesForMode(baseTokens: BaseTokens, mode: ThemeMode): CSSCustomProperty[] {
  const source = baseTokens instanceof Map ? baseTokens : (baseTokens[mode] ?? []);
  return source instanceof Map ? [...source].map(([name, value]) => ({ name, value, line: 1 })) : source;
}

/** Winning declaration of every token in a mode, with the theme loaded after the base tokens. */
export function cascadeTokens(
  baseTokens: BaseTokens,
  mode: ThemeMode,
  themeProperties: CSSCustomProperty[]
): Map<string, CascadedToken> {
  const winners = new Map<string, CascadedToken>();
  let firstSourceOrder = 0;

  for (const [properties, fromTheme] of [
    [basePropertiesForMode(baseTokens, mode), false],
    [themeProperties, true],
  ] as const) {
    let lastSourceOrder = firstSourceOrder;
    for (const [index, property] of properties.entries()) {
      const candidate: CascadedToken = {
        ...property,
        specificity: property.specificity ?? [0, 0, 0],
        sourceOrder: firstSourceOrder + (property.sourceOrder ?? index),
        fromTheme,
      };
      lastSourceOrder = Math.max(lastSourceOrder, candidate.sourceOrder);
      const existing = winners.get(property.name);
      if (!existing || candidateWins(existing, candidate)) winners.set(property.name, candidate);
    }
    firstSourceOrder = lastSourceOrder + 1;
  }

  return winners;
}

/** Token values as written, ready for `var()` resolution. */
export function tokenValues(cascaded: Map<string, CascadedToken>): TokenMap {
  return new Map([...cascaded].map(([name, { value }]) => [name, value]));
}
