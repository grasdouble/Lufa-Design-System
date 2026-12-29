/**
 * Contrast — Color Pair Provider
 *
 * Builds the list of (foreground, background, type) color pairs that must be
 * checked for WCAG AA contrast.  Pairs are derived from two sources, in
 * priority order:
 *
 * 1. Explicit metadata, set directly in the token source files under
 *    `extensions.lufa`:
 *    - `contrastWith`: dot-notation paths of the backgrounds to check in every mode.
 *    - `contrastWithByMode`: extra backgrounds to check in one mode only, keyed by
 *      mode name (e.g. the wider set of surfaces required in "high-contrast").
 *    - `contrastType`: what the token is, which sets the required ratio
 *      (see `requiredContrast` in `wcag.ts`):
 *      "text" (default), "control-text" (label on a filled control), "ui", or
 *      "decorative" (exempt from WCAG 1.4.11, so no pair is produced).
 *
 * 2. Dynamic inference: sibling-based algorithm that tries to find a
 *    `-background` sibling for any `-text` or `-border` token in the same
 *    namespace.  This handles the majority of same-namespace pairs
 *    (e.g. badge.variant.*.text → badge.variant.*.background).
 *
 * There are no hardcoded EXPLICIT_PAIRS — all contrast knowledge lives in the
 * token metadata.
 *
 * NOTE: This module only *provides* pairs.  Actual WCAG validation is
 * performed by `a11y.ts`.
 */

import type { ThemeMode } from './parse-css.js';
import type { ContrastType } from './wcag.js';
import { camelToKebab, dotPathToCSSVarSuffix, loadTokenMetadata } from './token-metadata.js';

/** Foreground suffix, background suffix, kind of content, and the only mode to check (every mode when omitted). */
export type ColorPair = [string, string, ContrastType, ThemeMode?];

type TokenMetadata = {
  value: unknown;
  type: string;
  extensions?: {
    lufa?: {
      contrastWith?: string[];
      contrastWithByMode?: Partial<Record<ThemeMode, string[]>>;
      contrastType?: ContrastType | 'decorative';
    };
  };
};

/**
 * Recursively walk the metadata and collect:
 * - All color token paths (for the sibling-fallback algorithm)
 * - All explicit (contrastWith) pairs from metadata annotations
 */
function extractFromMetadata(
  obj: Record<string, unknown>,
  prefix = ''
): { colorPaths: string[]; explicitPairs: ColorPair[]; decorativePaths: string[] } {
  const colorPaths: string[] = [];
  const explicitPairs: ColorPair[] = [];
  const decorativePaths: string[] = [];

  for (const [key, value] of Object.entries(obj)) {
    const kebabKey = camelToKebab(key);
    const currentPath = prefix ? `${prefix}-${kebabKey}` : kebabKey;

    if (value && typeof value === 'object') {
      const token = value as TokenMetadata;
      if ('value' in token && token.type === 'color') {
        colorPaths.push(currentPath);

        const { contrastType = 'text', contrastWith = [], contrastWithByMode = {} } = token.extensions?.lufa ?? {};
        if (contrastType === 'decorative') {
          decorativePaths.push(currentPath);
          continue;
        }
        for (const bgDotPath of contrastWith) {
          explicitPairs.push([currentPath, dotPathToCSSVarSuffix(bgDotPath), contrastType]);
        }
        for (const [mode, bgDotPaths] of Object.entries(contrastWithByMode)) {
          for (const bgDotPath of bgDotPaths) {
            explicitPairs.push([currentPath, dotPathToCSSVarSuffix(bgDotPath), contrastType, mode as ThemeMode]);
          }
        }
      } else if (!('value' in token)) {
        const nested = extractFromMetadata(value as Record<string, unknown>, currentPath);
        colorPaths.push(...nested.colorPaths);
        explicitPairs.push(...nested.explicitPairs);
        decorativePaths.push(...nested.decorativePaths);
      }
    }
  }

  return { colorPaths, explicitPairs, decorativePaths };
}

/**
 * Determine if a token path suffix indicates it should be checked as a
 * foreground (text or border) and what background it pairs with.
 *
 * Rules:
 * - Tokens ending in -text* (excluding -placeholder, -label, -helper-*): type 'text'
 * - Tokens containing -border- or ending in -border (excluding -color suffix): type 'ui'
 * - Skip: -disabled (WCAG exempt), overlay/backdrop/scrim/focus-ring/focus-outline (not foreground)
 * - Skip: primitive and core namespaces
 * - Background pairing: replace -text or -border segment with -background in the same path
 *   If no such sibling exists → skip (handled by contrastWith annotations for cross-namespace cases)
 * - Skip: annotated tokens. Their metadata is the full list of backgrounds, because a same-named
 *   sibling can be wrong (an outline button is seen against the page, not its transparent fill).
 */
function deriveSiblingPairs(colorTokenPaths: string[], annotatedPaths: Set<string>): ColorPair[] {
  const tokenSet = new Set(colorTokenPaths);
  const pairs: ColorPair[] = [];

  // Tokens to skip (not contrast foregrounds)
  const SKIP_PATTERNS = [
    'primitive',
    'core',
    '-disabled',
    'overlay',
    'backdrop',
    'scrim',
    'focus-ring',
    'focus-background',
    'focus-outline',
    '-placeholder',
    '-label',
    'helper-text',
    'divider',
    'close-button',
    'shared-',
    '-backdrop',
    '-modal-backdrop',
    'modal-close',
  ];

  for (const tokenPath of colorTokenPaths) {
    if (annotatedPaths.has(tokenPath) || SKIP_PATTERNS.some((p) => tokenPath.includes(p))) continue;

    let type: 'text' | 'ui' | null = null;

    // Determine if it's a text foreground
    if (
      tokenPath.includes('-text') &&
      !tokenPath.includes('-placeholder') &&
      !tokenPath.includes('-label') &&
      !tokenPath.includes('helper-text')
    ) {
      type = 'text';
    }
    // Determine if it's a border foreground
    else if (tokenPath.includes('-border') && !tokenPath.endsWith('-color')) {
      type = 'ui';
    }

    if (!type) continue;

    // Try to find a sibling background by replacing -text or -border with -background
    // e.g. "component-badge-variant-default-text" → "component-badge-variant-default-background"
    // e.g. "component-input-border-default" → "component-input-background-default"
    const bgCandidate = tokenPath
      .replace(/(.*)-text(-|$)/, '$1-background$2')
      .replace(/(.*)-border(-|$)/, '$1-background$2');

    if (bgCandidate !== tokenPath && tokenSet.has(bgCandidate)) {
      pairs.push([tokenPath, bgCandidate, type]);
    }
    // If no sibling background found → skip; cross-namespace cases are handled by contrastWith
  }

  return pairs;
}

/**
 * Build the final list of color pairs to check:
 * 1. Explicit pairs from contrastWith annotations (come first)
 * 2. Sibling-inferred pairs (fallback for tokens without annotations)
 * Deduplication is handled by tracking seen (fg|bg) keys.
 */
function buildColorPairs(explicitPairs: ColorPair[], siblingPairs: ColorPair[]): ColorPair[] {
  const seen = new Set<string>();
  const result: ColorPair[] = [];

  for (const pair of [...explicitPairs, ...siblingPairs]) {
    const key = `${pair[0]}|${pair[1]}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(pair);
    }
  }

  return result;
}

/**
 * Load color pairs to check by reading the design system token metadata.
 * Pairs are fully derived from metadata — no hardcoded lists.
 */
export async function getColorPairsToCheck(): Promise<ColorPair[]> {
  try {
    const tokensMetadata = await loadTokenMetadata();

    const { colorPaths, explicitPairs, decorativePaths } = extractFromMetadata(tokensMetadata);

    const annotatedPaths = new Set([...explicitPairs.map(([foreground]) => foreground), ...decorativePaths]);
    const siblingPairs = deriveSiblingPairs(colorPaths, annotatedPaths);

    return buildColorPairs(explicitPairs, siblingPairs);
  } catch (error) {
    throw new Error(
      'Failed to load token metadata from @grasdouble/lufa_design-system-tokens. ' +
        'Make sure the package is installed and built.',
      { cause: error }
    );
  }
}
