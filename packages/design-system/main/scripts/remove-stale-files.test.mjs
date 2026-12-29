import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { removeStaleFiles } from './remove-stale-files.mjs';

test('removes the files that the build did not write, and the folders left empty', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lufa-stale-'));
  try {
    for (const file of ['entry.mjs', 'Button/Button.mjs', 'Button/Renamed.mjs', 'Old/deep/Old.mjs', 'Old/Old.d.ts']) {
      mkdirSync(path.dirname(path.join(directory, file)), { recursive: true });
      writeFileSync(path.join(directory, file), '');
    }
    const written = ['entry.mjs', 'Button/Button.mjs'].map((file) => path.join(directory, file));
    removeStaleFiles(directory, new Set(written));

    const left = readdirSync(directory, { recursive: true }).map((file) => file.split(path.sep).join('/'));
    assert.deepEqual(left.sort(), ['Button', 'Button/Button.mjs', 'entry.mjs']);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
