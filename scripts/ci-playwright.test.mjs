import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const componentTests = read('.github/workflows/ds-tools-playwright-ct.yml');

test('each Playwright project runs in one of the browser jobs', () => {
  const config = read('packages/design-system/playwright/playwright-ct.config.ts');
  const projects = [...config.matchAll(/^\s+name: '([^']+)',$/gm)].map(([, name]) => name);

  assert.ok(projects.length > 0, 'no project found in the Playwright configuration');
  for (const project of projects) {
    assert.match(componentTests, new RegExp(`--project=${project}(?![\\w-])`), `CI does not run ${project}`);
  }
});

test('the required check waits for the browser jobs, and runs even when they fail', () => {
  const [, requiredJob] = componentTests.split('\n  playwright-component-tests:\n');

  assert.match(requiredJob, /name: Playwright Component Tests\n/);
  assert.match(requiredJob, /needs: test-browser\n/);
  // A skipped job passes a required check.
  assert.match(requiredJob, /if: always\(\)\n/);
  assert.match(requiredJob, /needs\.test-browser\.result != 'success'/);
});

test('a label cannot turn the required check into a skipped one', () => {
  assert.doesNotMatch(componentTests, /labeled/);
  assert.match(read('.github/workflows/ds-tools-playwright-snapshots.yml'), /types: \[labeled\]/);
});
