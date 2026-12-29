import assert from 'node:assert/strict';
import { test } from 'node:test';

import { completeSpecifiers } from './declaration-specifiers.mjs';

const files = new Set([
  '/dist/index.d.ts',
  '/dist/Box.d.ts',
  '/dist/Box/index.d.ts',
  '/dist/Button/index.d.ts',
  '/dist/Button/Button.d.ts',
  '/dist/Button/Button.types.d.ts',
]);
const rewrite = (content) => completeSpecifiers('/dist/Button/Button.d.ts', content, files, ['react', '@scope/ui']);

test('points each relative specifier at the file it means', () => {
  assert.equal(rewrite("export * from './Button.types';"), "export * from './Button.types.js';");
  assert.equal(rewrite("import type { A } from '../Button';"), "import type { A } from '../Button/index.js';");
  assert.equal(rewrite("import { A } from '.';"), "import { A } from './index.js';");
  assert.equal(rewrite('export { A } from "..";'), 'export { A } from "../index.js";');
});

test('prefers a file to a directory of the same name, as TypeScript does', () => {
  assert.equal(rewrite("export * from '../Box';"), "export * from '../Box.js';");
});

test('rewrites every specifier of a file, import types included', () => {
  assert.equal(
    rewrite("import { A } from '../Box';\nexport declare const b: import('./Button.types').B<import('../Button').C>;"),
    "import { A } from '../Box.js';\nexport declare const b: import('./Button.types.js').B<import('../Button/index.js').C>;"
  );
});

test('leaves packages, complete specifiers and comments alone', () => {
  const content =
    "/** @example import { A } from './missing'; */\nimport { B } from 'react';\nexport * from '../Box.js';";
  assert.equal(rewrite(content), content);
});

test('rejects a specifier that leads to no declaration file', () => {
  const expected = { message: /"\.\/missing".*\/dist\/Button\/Button\.d\.ts/ };
  assert.throws(() => rewrite("export * from './missing';"), expected);
  assert.throws(() => rewrite("export * from '../Missing.js';"), /"\.\.\/Missing\.js"/);
});

test('accepts only packages that a consumer installs', () => {
  const content = "import { A } from 'react/jsx-runtime';\nimport { B } from '@scope/ui/sub';";
  assert.equal(rewrite(content), content);
  assert.throws(() => rewrite("export declare const a: import('bundled-icons').A;"), {
    message: /"bundled-icons".*\/dist\/Button\/Button\.d\.ts/,
  });
  assert.throws(() => rewrite("import { A } from '@scope/other';"), /"@scope\/other"/);
});
