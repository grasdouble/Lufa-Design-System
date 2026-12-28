import { describe, expect, it } from 'vitest';

import { getColorPairsToCheck } from '../contrast.js';

describe('getColorPairsToCheck', () => {
  it('returns a non-empty array of color pairs', async () => {
    const pairs = await getColorPairsToCheck();
    expect(Array.isArray(pairs)).toBe(true);
    expect(pairs.length).toBeGreaterThan(40);
  });

  it('every pair names two tokens, a known content type and, optionally, a supported mode', async () => {
    const pairs = await getColorPairsToCheck();
    for (const [foreground, background, type, mode] of pairs) {
      expect(typeof foreground).toBe('string');
      expect(typeof background).toBe('string');
      expect(['text', 'control-text', 'ui']).toContain(type);
      expect([undefined, 'light', 'dark', 'high-contrast']).toContain(mode);
    }
  });

  it('checks filled controls in every state as control text', async () => {
    const pairs = await getColorPairsToCheck();
    for (const state of ['default', 'hover', 'active']) {
      expect(pairs).toContainEqual([
        'component-button-type-solid-variant-warning-text',
        `component-button-type-solid-variant-warning-background-${state}`,
        'control-text',
      ]);
    }
  });

  it('checks text against the wider set of surfaces in high-contrast mode only', async () => {
    const pairs = await getColorPairsToCheck();
    expect(pairs).toContainEqual([
      'semantic-interactive-link-default',
      'semantic-ui-background-surface-raised',
      'text',
      'high-contrast',
    ]);
  });

  it('uses the annotated backgrounds of a token instead of inferring a same-named sibling', async () => {
    const pairs = await getColorPairsToCheck();
    const backgrounds = pairs
      .filter(([foreground]) => foreground === 'component-button-type-outline-border-default')
      .map(([, background]) => background);
    expect(backgrounds).toEqual(['semantic-ui-background-page', 'semantic-ui-background-surface-default']);
  });

  it('checks the pressed fill of outline buttons, whose border is decorative', async () => {
    const pairs = await getColorPairsToCheck();
    for (const variant of ['primary', 'secondary', 'success', 'destructive', 'warning', 'info']) {
      const token = `component-button-type-outline-variant-${variant}`;
      for (const background of ['semantic-ui-background-page', 'semantic-ui-background-surface-default']) {
        expect(pairs).toContainEqual([`${token}-background-active`, background, 'ui']);
      }
      expect(pairs.some(([foreground]) => foreground === `${token}-border-active`)).toBe(false);
    }
  });

  it('exempts decorative borders but not control borders', async () => {
    const foregrounds = new Set((await getColorPairsToCheck()).map(([foreground]) => foreground));
    expect(foregrounds).not.toContain('semantic-ui-border-default');
    expect(foregrounds).not.toContain('component-card-border');
    expect(foregrounds).toContain('semantic-interactive-border-default');
    expect(foregrounds).toContain('component-input-border-default');
  });

  it('pair paths use kebab-case CSS var suffixes (no dots, no camelCase segments)', async () => {
    const pairs = await getColorPairsToCheck();
    for (const [fg, bg] of pairs) {
      expect(fg).not.toContain('.');
      expect(bg).not.toContain('.');
      // Should not contain uppercase letters
      expect(fg).toBe(fg.toLowerCase());
      expect(bg).toBe(bg.toLowerCase());
    }
  });

  it('produces no duplicate (fg|bg) pairs', async () => {
    const pairs = await getColorPairsToCheck();
    const keys = pairs.map(([fg, bg]) => `${fg}|${bg}`);
    const uniqueKeys = new Set(keys);
    expect(keys.length).toBe(uniqueKeys.size);
  });

  it('includes at least one explicit contrastWith pair (cross-namespace)', async () => {
    const pairs = await getColorPairsToCheck();
    // Explicit cross-namespace pairs link semantic/component tokens to
    // semantic-ui-background-page or similar backgrounds that differ from the
    // foreground's own namespace.
    const hasExplicit = pairs.some(([fg, bg]) => {
      // A cross-namespace pair: fg is in component/semantic namespace, bg is in semantic-ui
      return fg.startsWith('component-') && bg.includes('background');
    });
    expect(hasExplicit).toBe(true);
  });

  it('includes sibling-inferred pairs (same namespace -text → -background)', async () => {
    const pairs = await getColorPairsToCheck();
    // Sibling pairs: badge.variant.*.text → badge.variant.*.background
    const hasSibling = pairs.some(
      ([fg, bg]) =>
        fg.includes('-text') && bg.includes('-background') && fg.replace(/-text(-|$)/, '-background$1') === bg
    );
    expect(hasSibling).toBe(true);
  });

  it('does not include primitive or core namespace tokens as foreground', async () => {
    const pairs = await getColorPairsToCheck();
    for (const [fg] of pairs) {
      expect(fg.startsWith('primitive')).toBe(false);
      expect(fg.startsWith('core')).toBe(false);
    }
  });

  it('does not include disabled tokens', async () => {
    const pairs = await getColorPairsToCheck();
    for (const [fg, bg] of pairs) {
      expect(fg).not.toContain('-disabled');
      expect(bg).not.toContain('-disabled');
    }
  });

  it('returns the same result on repeated calls (deterministic)', async () => {
    const pairs1 = await getColorPairsToCheck();
    const pairs2 = await getColorPairsToCheck();
    expect(pairs1).toEqual(pairs2);
  });
});
