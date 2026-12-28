import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describe, test } from 'node:test';
import { ESLint } from 'eslint';

import { PACKAGE_ROOT, validate } from './validate-components/index.mjs';

const FIXTURES = path.join(import.meta.dirname, 'validate-components/fixtures');
const CLI = path.join(import.meta.dirname, 'validate-components.js');

const fixture = (name) => path.join(FIXTURES, name);
const run = (name, exceptions = []) => validate({ dir: fixture(name), exceptions });
const format = ({ file, line, rule, value }) => `${file}:${line} ${rule} ${value}`;

/**
 * Fixtures state their own findings: `expect: RULE value | RULE value` applies to its
 * line, `expect-next:` and `expect-previous:` to the neighbouring one.
 */
function expectedFindings(name) {
  const offsets = { '': 0, '-next': 1, '-previous': -1 };
  return fs
    .readdirSync(fixture(name))
    .flatMap((entry) => {
      const file = path.relative(PACKAGE_ROOT, path.join(fixture(name), entry));
      const lines = fs.readFileSync(path.join(fixture(name), entry), 'utf8').split('\n');
      return lines.flatMap((text, index) =>
        [...text.matchAll(/expect(-next|-previous|): (.+?)\s*(?:\*\/|$)/g)].flatMap(([, offset, findings]) =>
          findings.split(' | ').map((finding) => `${file}:${index + 1 + offsets[offset]} ${finding}`)
        )
      );
    })
    .sort();
}

const cli = (...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: PACKAGE_ROOT, encoding: 'utf8' });

describe('rules', () => {
  for (const name of [
    'props/fail',
    'a11y/fail',
    'styles/fail',
    'generated/fail',
    'unresolved',
    'type-export/fail',
    'client/fail',
  ]) {
    test(`${name} reports exactly the marked lines`, () => {
      const expected = expectedFindings(name);
      const { errors, warnings } = run(name);
      assert.notEqual(expected.length, 0);
      assert.deepEqual([...errors, ...warnings].map(format).sort(), expected);
    });
  }

  for (const name of ['props/pass', 'a11y/pass', 'styles/pass', 'generated/pass', 'type-export/pass', 'client/pass']) {
    test(`${name} reports nothing`, () => {
      const { errors, warnings, fileCount } = run(name);
      assert.notEqual(fileCount, 0);
      assert.deepEqual([...errors, ...warnings].map(format), []);
    });
  }
});

describe('exceptions', () => {
  const file = path.relative(PACKAGE_ROOT, fixture('generated/fail/sample.utilities.config.cjs'));
  const exception = { file, property: 'width', value: '100vw', reason: 'Full-bleed width.' };
  const rules = (exceptions) =>
    run('generated/fail', exceptions)
      .errors.filter(({ rule }) => rule.endsWith('_EXCEPTION'))
      .map(({ rule }) => rule);

  test('hides only the finding with the same file, property and value', () => {
    const before = run('generated/fail').errors.map(format);
    const after = run('generated/fail', [exception]).errors.map(format);
    assert.deepEqual(
      before.filter((finding) => !after.includes(finding)),
      before.filter((finding) => finding.endsWith(' 100vw'))
    );
    assert.equal(after.length, before.length - 1);
  });

  test('fails when no finding needs it', () => {
    assert.deepEqual(rules([{ ...exception, property: 'height' }]), ['UNUSED_EXCEPTION']);
    assert.deepEqual(rules([{ ...exception, value: '50vw' }]), ['UNUSED_EXCEPTION']);
    assert.deepEqual(rules([exception, exception]), ['UNUSED_EXCEPTION']);
  });

  test('fails without a reason or with an incomplete target', () => {
    assert.deepEqual(rules([{ ...exception, reason: ' ' }]), ['INVALID_EXCEPTION']);
    assert.deepEqual(rules([{ file, reason: 'Whole file.' }]), ['INVALID_EXCEPTION']);
  });

  test('is not evaluated when its file is outside the scanned directory', () => {
    assert.deepEqual(rules([{ ...exception, file: 'src/foundation/Box/box.utilities.config.cjs' }]), []);
  });
});

describe('command line', () => {
  test('exits with 0 on valid sources and 1 on errors, with a clickable location', () => {
    assert.equal(cli('--dir', fixture('styles/pass')).status, 0);
    const { status, stdout } = cli('--dir', fixture('styles/fail'));
    assert.equal(status, 1);
    assert.match(stdout, /scripts\/validate-components\/fixtures\/styles\/fail\/Values\.module\.css:2\b.*#fff/);
  });

  test('--strict turns warnings into a failure', () => {
    assert.equal(cli('--dir', fixture('type-export/fail')).status, 0);
    assert.equal(cli('--dir', fixture('type-export/fail'), '--strict').status, 1);
  });

  test('refuses to pass without having checked anything', () => {
    assert.equal(cli('--dir').status, 1);
    assert.equal(cli('--dir', '--strict').status, 1);
    assert.equal(cli('--dir', fixture('does-not-exist')).status, 1);
    assert.equal(cli('--unknown').status, 1);
  });
});

test('ESLint forbids token imports in component files', async () => {
  const config = await new ESLint({ cwd: PACKAGE_ROOT }).calculateConfigForFile('src/content/Badge/Badge.tsx');
  const [severity, options] = config.rules['no-restricted-imports'] ?? [];
  assert.equal(severity, 2);
  assert.deepEqual(options.patterns[0].group, ['@grasdouble/lufa_design-system-tokens']);
});
