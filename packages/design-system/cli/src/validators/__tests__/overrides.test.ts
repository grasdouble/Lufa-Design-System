import { describe, expect, it } from 'vitest';

import { parseThemeCSSContent } from '../../utils/parse-css.js';
import { findLostOverrides } from '../overrides.js';

const baseTokens = Object.fromEntries(
  parseThemeCSSContent(`
    [data-theme] { --lufa-radius: 8px; }
    [data-theme], [data-theme][data-mode='light'] { --lufa-text: #111; }
    [data-theme][data-mode='dark'] { --lufa-text: #eee; }
    [data-theme][data-mode='high-contrast'] { --lufa-text: #fff; }
  `)
);

describe('Lost overrides', () => {
  it('reports a token whose base value for a mode wins over the theme, with its line', () => {
    const content = `[data-theme='test'] {
      --lufa-radius: 0;
      --lufa-text: #003;
    }
    [data-theme='test'][data-mode='dark'] { --lufa-text: #ccf; }`;

    expect(findLostOverrides(content, baseTokens)).toEqual([
      { mode: 'light', token: '--lufa-text', line: 3 },
      { mode: 'high-contrast', token: '--lufa-text', line: 3 },
    ]);
  });

  it('reports nothing when each mode declares the tokens that change with it', () => {
    const content = `
      [data-theme='test'], [data-theme='test'][data-mode='light'] { --lufa-radius: 0; --lufa-text: #003; }
      [data-theme='test'][data-mode='dark'] { --lufa-text: #ccf; }
      [data-theme='test'][data-mode='high-contrast'] { --lufa-text: #ff0; }`;

    expect(findLostOverrides(content, baseTokens)).toEqual([]);
  });

  it('ignores a declaration that another rule of the same theme replaces', () => {
    const content = `
      [data-theme='test'] { --lufa-text: #003; }
      [data-theme='test'][data-mode] { --lufa-text: #ccf; }`;

    expect(findLostOverrides(content, baseTokens)).toEqual([]);
  });
});
