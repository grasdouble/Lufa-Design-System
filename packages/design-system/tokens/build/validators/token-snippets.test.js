import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { validateTokens } from './token-consistency.js';

const snippets = JSON.parse(
  fs.readFileSync(new URL('../../../../../.vscode/lufa-tokens.code-snippets', import.meta.url), 'utf8')
);

const CHOICE = /\$\{\d+\|((?:\\.|[^|\\])*)\|\}/g;

const choicesOf = (options) => options.match(/(?:\\.|[^,\\])+/g).map((option) => option.replace(/\\([,|\\])/g, '$1'));

/** The token that VS Code inserts when the author takes the given option of every choice, and every default text. */
const expand = (body, option) => {
  const text = body
    .join('\n')
    .replace(CHOICE, (_, options) => choicesOf(options)[option] ?? choicesOf(options)[0])
    .replace(/\$\{\d+:([^}]*)\}/g, '$1')
    .replace(/(?<!\\)\$\d/g, '')
    .replace(/\\\$/g, '$');
  return JSON.parse(`{${text}}`);
};

/** The levels where each snippet can be used. The ones not listed hold a raw value and can be used at any level. */
const LEVELS = {
  'lufa-token-ref': ['core', 'semantic', 'component'],
  'lufa-token-primitive-color': ['primitive'],
  'lufa-token-core': ['core'],
  'lufa-token-semantic': ['semantic'],
  'lufa-token-component': ['component'],
};

for (const [name, { prefix, body }] of Object.entries(snippets)) {
  test(`${name}: every choice gives a valid token`, () => {
    const optionCount = Math.max(1, ...[...body.join('\n').matchAll(CHOICE)].map(([, list]) => choicesOf(list).length));

    for (const level of LEVELS[prefix] ?? ['primitive', 'core', 'semantic', 'component']) {
      for (let option = 0; option < optionCount; option += 1) {
        const { errors } = validateTokens({ [level]: expand(body, option) });
        assert.deepEqual(
          errors.map(({ message }) => message),
          []
        );
      }
    }
  });
}
