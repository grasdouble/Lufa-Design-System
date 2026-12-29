/**
 * WCAG 2.2 contrast validation for Lufa themes: AA, and AAA text in high-contrast mode.
 */

import { readFileSync } from 'node:fs';

import type { BaseTokens, TokenMap } from '../utils/cascade.js';
import type { ColorPair } from '../utils/contrast.js';
import type { ThemeMode } from '../utils/parse-css.js';
import type { ContrastType } from '../utils/wcag.js';
import { cascadeTokens, loadBaseTokens, tokenValues } from '../utils/cascade.js';
import { getColorPairsToCheck } from '../utils/contrast.js';
import { parseThemeCSSContent, resolveCSSVarValue, resolveCSSVarValueDetailed } from '../utils/parse-css.js';
import { getContrastRatio, legibleDisabledContrast, requiredContrast } from '../utils/wcag.js';

export type A11yMode = ThemeMode;

export type A11yViolation = {
  foreground: string;
  background: string;
  ratio: number;
  required: number;
  type: ContrastType;
  mode: A11yMode;
};

export type SkippedContrastCheck = {
  foreground: string;
  background: string;
  reason: string;
};

/** Disabled text that is hard to read. WCAG exempts it, so it never fails the validation. */
export type FaintDisabledText = {
  foreground: string;
  background: string;
  ratio: number;
  recommended: number;
};

export type A11yModeResult = {
  mode: A11yMode;
  valid: boolean;
  violations: A11yViolation[];
  totalChecks: number;
  skipped: number;
  skippedChecks: SkippedContrastCheck[];
  faintDisabledText: FaintDisabledText[];
};

export type A11yResult = {
  valid: boolean;
  modes: A11yModeResult[];
  totalViolations: number;
  errors: string[];
};

const DISABLED_TEXT_PAIRS = [
  ['--lufa-semantic-interactive-text-disabled', '--lufa-semantic-interactive-background-disabled'],
  ['--lufa-component-input-text-disabled', '--lufa-component-input-background-disabled'],
] as const;

function findFaintDisabledText(mergedTokens: TokenMap, mode: A11yMode): FaintDisabledText[] {
  const recommended = legibleDisabledContrast(mode);
  return DISABLED_TEXT_PAIRS.flatMap(([foreground, background]) => {
    const text = resolveCSSVarValue(`var(${foreground})`, mergedTokens);
    const surface = resolveCSSVarValue(`var(${background})`, mergedTokens);
    const ratio = text && surface ? getContrastRatio(text, surface) : null;
    if (ratio === null || ratio >= recommended) return [];
    return [{ foreground, background, ratio: Math.round(ratio * 100) / 100, recommended }];
  });
}

function validateMode(mergedTokens: TokenMap, mode: A11yMode, colorPairs: ColorPair[]): A11yModeResult {
  const violations: A11yViolation[] = [];
  const skippedChecks: SkippedContrastCheck[] = [];
  const modePairs = colorPairs.filter(([, , , onlyMode]) => !onlyMode || onlyMode === mode);

  for (const [foregroundSuffix, backgroundSuffix, type] of modePairs) {
    const foreground = `--lufa-${foregroundSuffix}`;
    const background = `--lufa-${backgroundSuffix}`;
    const foregroundRaw = mergedTokens.get(foreground);
    const backgroundRaw = mergedTokens.get(background);

    if (foregroundRaw === undefined || backgroundRaw === undefined) {
      const missing = [foregroundRaw === undefined ? foreground : null, backgroundRaw === undefined ? background : null]
        .filter(Boolean)
        .join(', ');
      skippedChecks.push({ foreground, background, reason: `missing token(s): ${missing}` });
      continue;
    }

    const foregroundResolution = resolveCSSVarValueDetailed(`var(${foreground})`, mergedTokens);
    const backgroundResolution = resolveCSSVarValueDetailed(`var(${background})`, mergedTokens);
    if (foregroundResolution.value === null || backgroundResolution.value === null) {
      const reasons = [
        foregroundResolution.value === null ? `${foreground}: ${foregroundResolution.reason}` : null,
        backgroundResolution.value === null ? `${background}: ${backgroundResolution.reason}` : null,
      ]
        .filter(Boolean)
        .join('; ');
      skippedChecks.push({ foreground, background, reason: reasons });
      continue;
    }

    const ratio = getContrastRatio(foregroundResolution.value, backgroundResolution.value);
    if (ratio === null) {
      skippedChecks.push({
        foreground,
        background,
        reason: `unsupported contrast colors: "${foregroundResolution.value}" on "${backgroundResolution.value}"`,
      });
      continue;
    }

    const required = requiredContrast(type, mode);
    if (ratio < required) {
      violations.push({
        foreground,
        background,
        ratio: Math.round(ratio * 100) / 100,
        required,
        type,
        mode,
      });
    }
  }

  return {
    mode,
    valid: violations.length === 0,
    violations,
    totalChecks: modePairs.length - skippedChecks.length,
    skipped: skippedChecks.length,
    skippedChecks,
    faintDisabledText: findFaintDisabledText(mergedTokens, mode),
  };
}

/**
 * Validate theme CSS content with explicit base tokens and metadata pairs.
 */
export function validateA11yContent(content: string, baseTokens: BaseTokens, colorPairs: ColorPair[]): A11yResult {
  const themeModes = parseThemeCSSContent(content);
  const modes: A11yModeResult[] = [];
  const errors: string[] = [];

  for (const mode of ['light', 'dark', 'high-contrast'] as const) {
    const properties = themeModes.get(mode);
    if (!properties) continue;
    const merged = tokenValues(cascadeTokens(baseTokens, mode, properties));
    modes.push(validateMode(merged, mode, colorPairs));
  }

  if (modes.length === 0) {
    errors.push('No supported [data-theme] rules found');
  }

  const totalViolations = modes.reduce((total, mode) => total + mode.violations.length, 0);
  return {
    valid: errors.length === 0 && modes.every((mode) => mode.valid),
    modes,
    totalViolations,
    errors,
  };
}

/**
 * Validate WCAG contrast for a theme file across every declared mode.
 */
export async function validateA11y(themePath: string): Promise<A11yResult> {
  const [colorPairs, content] = await Promise.all([
    getColorPairsToCheck(),
    Promise.resolve(readFileSync(themePath, 'utf-8')),
  ]);
  return validateA11yContent(content, loadBaseTokens(), colorPairs);
}
