import assert from 'node:assert/strict';
import test from 'node:test';

import { cssVariablesWithModes } from './css-variables-with-modes.js';

const token = (path, $value, modes) => ({
  path: path.split('.'),
  $value,
  original: { $value, $extensions: { lufa: { modes } } },
});

const css = cssVariablesWithModes.format({
  dictionary: {
    allTokens: [
      token('ui.radius', '8px'),
      token('ui.text', '#111111', { dark: '#eeeeee', 'high-contrast': '{ui.white}' }),
      token('ui.white', '#ffffff'),
    ],
  },
  options: { outputReferences: true },
});

/** Selectors of every rule that declares a variable, with the value it gives. */
const declarations = (name) =>
  [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].flatMap(([, selectors, body]) => {
    const value = new RegExp(`${name}: ([^;]+);`).exec(body)?.[1];
    const list = selectors.replace(/\/\*[\s\S]*?\*\//g, '').split(',');
    return value ? [[list.map((selector) => selector.trim()), value]] : [];
  });

test('a token without modes is declared once, so a [data-theme] rule can override it in every mode', () => {
  assert.deepEqual(declarations('--lufa-ui-radius'), [[['[data-theme]'], '8px']]);
});

test('a token with modes is declared for light, with and without data-mode, then for each other mode', () => {
  assert.deepEqual(declarations('--lufa-ui-text'), [
    [['[data-theme]', "[data-theme][data-mode='light']"], '#111111'],
    [["[data-theme][data-mode='dark']"], '#eeeeee'],
    [["[data-theme][data-mode='high-contrast']"], 'var(--lufa-ui-white)'],
  ]);
});
