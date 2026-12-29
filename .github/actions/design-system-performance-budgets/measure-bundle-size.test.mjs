import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { measureBundleSize } from './measure-bundle-size.mjs';

const MANIFEST = {
  name: 'fixture',
  type: 'module',
  exports: { '.': { types: './dist/index.d.ts', import: './dist/entry.mjs' }, './style.css': './dist/style.css' },
  peerDependencies: { react: '*' },
  sideEffects: ['**/*.css'],
};

// `displayName` keeps a component in the bundle of a consumer that does not import it
const BUTTON = `// A long comment that minification removes from the code of the consumer
import { forwardRef } from 'react';
import { jsx } from 'react/jsx-runtime';
const Button = forwardRef((props, ref) => jsx('button', { ...props, ref }));
Button.displayName = 'Button';
`;
const MODAL = `import { forwardRef } from 'react';
const longDescriptionOfTheModal = '${'modal '.repeat(400)}';
const Modal = forwardRef(() => longDescriptionOfTheModal);
Modal.displayName = 'Modal';
`;

const SPLIT = {
  'package.json': JSON.stringify(MANIFEST),
  'dist/entry.mjs': `export { Button } from './Button.mjs';\nexport { Modal } from './Modal.mjs';\n`,
  'dist/Button.mjs': `${BUTTON}export { Button };\n`,
  'dist/Modal.mjs': `${MODAL}export { Modal };\n`,
  'dist/style.css': `:root {\n  --color-brand: #1d4ed8;\n}\n.button {\n  color: var(--color-brand);\n}\n`,
};
const SINGLE_FILE = {
  ...SPLIT,
  'dist/entry.mjs': `${BUTTON}${MODAL.replace(/^import.*\n/, '')}export { Button, Modal };\n`,
};

async function withPackage(files, callback) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lufa-bundle-'));
  try {
    for (const [name, content] of Object.entries(files)) {
      if (content === undefined) continue;
      mkdirSync(path.dirname(path.join(directory, name)), { recursive: true });
      writeFileSync(path.join(directory, name), content);
    }
    await callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const measure = async (files) => {
  let sizes;
  await withPackage(files, async (directory) => {
    sizes = await measureBundleSize(directory);
  });
  return Object.fromEntries(Object.entries(sizes).map(([key, value]) => [key, Number(value)]));
};

test('everything counts each module, minified, without the peer dependencies', async () => {
  const { js_kb, published_kb, css_kb } = await measure(SPLIT);
  assert.ok(js_kb > ('modal '.length * 400) / 1024, `${js_kb} KB does not contain the modal`);
  assert.ok(js_kb < published_kb - css_kb);
  assert.ok(js_kb < 4, `${js_kb} KB contains React`);
});

test('a consumer of Button does not download the other components', async () => {
  const { button_js_kb, js_kb } = await measure(SPLIT);
  assert.ok(button_js_kb > 0);
  assert.ok(button_js_kb < js_kb / 4, `Button alone is ${button_js_kb} KB of ${js_kb} KB`);
});

test('the size of Button shows a package that cannot be tree-shaken', async () => {
  const withoutSideEffects = { ...MANIFEST, sideEffects: undefined };
  for (const files of [SINGLE_FILE, { ...SPLIT, 'package.json': JSON.stringify(withoutSideEffects) }]) {
    const { button_js_kb, js_kb } = await measure(files);
    assert.ok(button_js_kb > js_kb / 2, `Button alone is ${button_js_kb} KB of ${js_kb} KB`);
  }
});

test('CSS is counted as published, without minification', async () => {
  const { css_kb } = await measure(SPLIT);
  assert.equal(css_kb, Number((Buffer.byteLength(SPLIT['dist/style.css']) / 1024).toFixed(2)));
});

test('sizes are reported with two decimals, and gzip is smaller', async () => {
  await withPackage(SPLIT, async (directory) => {
    const sizes = await measureBundleSize(directory);
    for (const value of Object.values(sizes)) assert.match(value, /^\d+\.\d{2}$/);
    assert.ok(Number(sizes.gzip_kb) < Number(sizes.total_kb));
  });
});

test('published files are byte-identical after measuring', async () => {
  await withPackage(SPLIT, async (directory) => {
    const read = () => Object.keys(SPLIT).map((name) => readFileSync(path.join(directory, name), 'utf8'));
    await measureBundleSize(directory);
    assert.deepEqual(read(), Object.values(SPLIT));
  });
});

for (const [name, pattern] of [
  ['dist/entry.mjs', /entry\.mjs/],
  ['dist/style.css', /style\.css/],
  ['dist/Modal.mjs', /Modal\.mjs/],
]) {
  test(`throws a clear error when ${name} is missing`, async () => {
    await withPackage({ ...SPLIT, [name]: undefined }, async (directory) => {
      await assert.rejects(() => measureBundleSize(directory), pattern);
    });
  });
}

test('throws instead of returning a size for invalid JavaScript', async () => {
  await withPackage({ ...SPLIT, 'dist/Button.mjs': 'export const = ;' }, async (directory) => {
    await assert.rejects(() => measureBundleSize(directory), /Button\.mjs/);
  });
});

test('throws when Button is not exported', async () => {
  await withPackage({ ...SPLIT, 'dist/entry.mjs': `export { Modal } from './Modal.mjs';\n` }, async (directory) => {
    await assert.rejects(() => measureBundleSize(directory), /Button/);
  });
});
