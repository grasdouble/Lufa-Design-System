import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { measureBundleSize } from './measure-bundle-size.mjs';

const COMMENTED_JS = `// Public entry point with a long comment that minification removes
/**
 * Adds two values.
 * @param {number} firstOperandValue
 * @param {number} secondOperandValue
 */
export function addTwoOperandValues(firstOperandValue, secondOperandValue) {
  const resultOfAddition = firstOperandValue + secondOperandValue;
  return resultOfAddition;
}
`;

const STYLE_CSS = `:root {\n  --color-brand-primary: #1d4ed8;\n  --spacing-medium: 16px;\n}\n.button {\n  color: var(--color-brand-primary);\n  padding: var(--spacing-medium);\n}\n`;

async function withDist(files, callback) {
  const directory = mkdtempSync(path.join(tmpdir(), 'lufa-bundle-'));
  try {
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(path.join(directory, name), content);
    }
    await callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('minified total is smaller than the published total for commented JavaScript', async () => {
  await withDist({ 'lufa-ui.mjs': COMMENTED_JS, 'style.css': STYLE_CSS }, async (dist) => {
    const sizes = await measureBundleSize(dist);
    assert.ok(Number(sizes.total_kb) < Number(sizes.published_kb));
    assert.ok(Number(sizes.js_kb) < Number(sizes.published_kb) - Number(sizes.css_kb));
  });
});

test('CSS is counted as published, without minification', async () => {
  await withDist({ 'lufa-ui.mjs': COMMENTED_JS, 'style.css': STYLE_CSS }, async (dist) => {
    const sizes = await measureBundleSize(dist);
    const cssKb = (Buffer.byteLength(STYLE_CSS) / 1024).toFixed(2);
    assert.equal(sizes.css_kb, cssKb);
  });
});

test('gzip size is smaller than the minified total and reported with two decimals', async () => {
  await withDist({ 'lufa-ui.mjs': COMMENTED_JS, 'style.css': STYLE_CSS }, async (dist) => {
    const sizes = await measureBundleSize(dist);
    assert.match(sizes.gzip_kb, /^\d+\.\d{2}$/);
    assert.ok(Number(sizes.gzip_kb) < Number(sizes.total_kb));
  });
});

test('published files are byte-identical after measuring', async () => {
  await withDist({ 'lufa-ui.mjs': COMMENTED_JS, 'style.css': STYLE_CSS }, async (dist) => {
    const before = [readFileSync(path.join(dist, 'lufa-ui.mjs')), readFileSync(path.join(dist, 'style.css'))];
    await measureBundleSize(dist);
    const after = [readFileSync(path.join(dist, 'lufa-ui.mjs')), readFileSync(path.join(dist, 'style.css'))];
    assert.deepEqual(after, before);
  });
});

test('throws a clear error when lufa-ui.mjs is missing', async () => {
  await withDist({ 'style.css': STYLE_CSS }, async (dist) => {
    await assert.rejects(() => measureBundleSize(dist), /lufa-ui\.mjs/);
  });
});

test('throws a clear error when style.css is missing', async () => {
  await withDist({ 'lufa-ui.mjs': COMMENTED_JS }, async (dist) => {
    await assert.rejects(() => measureBundleSize(dist), /style\.css/);
  });
});

test('throws instead of returning a size for invalid JavaScript', async () => {
  await withDist({ 'lufa-ui.mjs': 'export const = ;', 'style.css': STYLE_CSS }, async (dist) => {
    await assert.rejects(() => measureBundleSize(dist), /lufa-ui\.mjs/);
  });
});
