import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { fileURLToPath, URL } from 'node:url';

import { createTestReport, readResults } from './test-report.mjs';

/**
 * The fixtures are cut from real reports of Playwright 1.62.1: only the fields that the script reads, and `stats` counted
 * again. `passed`, `missing-snapshots`, `many-failures` and `visual-difference` come from CI runs of this workflow. No run
 * had the other cases, so they come from small suites written for them.
 */
const fixturePath = (name) => fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url));
const fixture = (name) => readResults(fixturePath(name));

const RUN_URL = 'https://github.com/grasdouble/Lufa-Design-System/actions/runs/1';
const report = (outcome, results, budgetSeconds = 720) =>
  createTestReport({ outcome, results, budgetSeconds, runUrl: RUN_URL });

const heading = ({ comment }) => comment.match(/^### .*$/m)[0];
const listed = ({ comment }) => comment.split('\n').filter((line) => line.startsWith('- `'));

test('a green run gives the counts of each browser project', () => {
  const result = report('success', fixture('passed'));

  assert.equal(result.status, 'success');
  assert.equal(result.visualDiffs, 0);
  assert.equal(heading(result), '### ✅ All tests passed');
  assert.ok(result.comment.startsWith('<!-- playwright-ct-results -->\n'), 'the marker replaces the existing comment');
  assert.deepEqual(
    result.comment.split('\n').filter((line) => line.startsWith('|')),
    [
      '| Project | Passed | Failed | Flaky | Skipped |',
      '| --- | ---: | ---: | ---: | ---: |',
      '| `chromium-light` | 1 | 0 | 0 | 1 |',
      '| `chromium-dark` | 1 | 0 | 0 | 0 |',
      '| `firefox` | 0 | 0 | 0 | 1 |',
      '| `webkit` | 1 | 0 | 0 | 0 |',
      '| **Total** | **3** | **0** | **0** | **2** |',
    ]
  );
  assert.ok(result.comment.includes(`(${RUN_URL})`));
  assert.deepEqual(listed(result), []);
});

test('a failure in one project counts, although Playwright marks the merged spec as ok', () => {
  const results = fixture('missing-snapshots');
  assert.equal(results.suites[0].suites[0].specs[0].ok, true);
  const result = report('failure', results);

  assert.equal(result.status, 'failure');
  assert.equal(heading(result), '### ❌ 2 tests failed');
  assert.ok(result.comment.includes('| `chromium-dark` | 0 | 2 | 0 | 0 |'));
  assert.ok(result.comment.includes('| **Total** | **2** | **2** | **0** | **0** |'));
  assert.deepEqual(listed(result), [
    '- `[chromium-dark] › src/feedback/Alert.spec.tsx:89 › Visual Regression › should match snapshot for all variants` — missing snapshot',
    '- `[chromium-dark] › src/interaction/Accordion.spec.tsx:204 › Visual Regression › should match snapshot for all states` — missing snapshot',
  ]);
  assert.match(result.comment, /`snapshot-update` label/);
  assert.equal(result.visualDiffs, 0);
});

test('a flaky test is named, and does not fail the run', () => {
  const result = report('success', fixture('flaky'));

  assert.equal(result.status, 'success');
  assert.equal(heading(result), '### ✅ All tests passed, 1 of them flaky');
  assert.ok(result.comment.includes('| `webkit` | 0 | 0 | 1 | 0 |'));
  assert.equal(listed(result).length, 1);
  assert.match(listed(result)[0], /^- `\[webkit\] › .*Popover › should open once the page is ready`/);
});

test('a visual difference is named and counted once, whatever the number of attempts', () => {
  const result = report('failure', fixture('visual-difference'));

  assert.equal(result.visualDiffs, 2);
  assert.equal(heading(result), '### ❌ 2 tests failed');
  assert.equal(listed(result).length, 2);
  for (const line of listed(result)) assert.match(line, / — visual difference$/);
  assert.match(result.comment, /`visual-diffs` artifact/);
});

test('tests skipped by an earlier failure are never reported as passed', () => {
  const result = report('skipped', undefined);

  assert.equal(result.status, 'not-run');
  assert.equal(heading(result), '### ⚠️ The tests did not run');
  assert.doesNotMatch(result.comment, /passed|✅|\|/i);
});

test('a cancelled run is never reported as passed', () => {
  const result = report('cancelled', undefined);

  assert.equal(result.status, 'not-run');
  assert.equal(heading(result), '### ⚠️ The test run was cancelled');
  assert.doesNotMatch(result.comment, /passed|✅/i);
});

test('a crash without a report is a failure without counts', () => {
  const result = report('failure', undefined);

  assert.equal(result.status, 'failure');
  assert.equal(heading(result), '### ❌ The test run failed');
  assert.match(result.comment, /no report/);
  assert.doesNotMatch(result.comment, /\|/);
});

test('a green run without a report stays green, and says that the counts are missing', () => {
  const result = report('success', undefined);

  assert.equal(result.status, 'success');
  assert.match(result.comment, /no report/);
});

test('an error outside the tests is shown when no test failed', () => {
  const result = report('failure', fixture('load-error'));

  assert.equal(result.status, 'failure');
  assert.equal(heading(result), '### ❌ The test run failed');
  assert.deepEqual(listed(result), ['- `Error: Cannot load <b>this</b> file`', '- `Error: No tests found`']);
});

test('tests that did not run are not counted as skipped', () => {
  const { comment } = report('failure', fixture('stopped-early'));

  assert.ok(comment.includes('| **Total** | **0** | **1** | **0** | **0** |'));
  assert.match(comment, /5 tests did not run/);
});

test('a long list of failures stops after 20 names', () => {
  const result = report('failure', fixture('many-failures'));

  assert.equal(heading(result), '### ❌ 23 tests failed');
  assert.equal(listed(result).length, 20);
  assert.match(result.comment, /^- … and 3 more$/m);
  assert.equal(result.visualDiffs, 8);
});

test('names and errors cannot leave their code span', () => {
  const result = report('failure', fixture('hostile-names'));
  const lines = listed({ comment: result.comment.replaceAll(/^- `+ ?/gm, '- `') });

  assert.equal(lines.length, 2);
  assert.doesNotMatch(result.comment, /^(## heading|- @|::error)/m);
  for (const line of result.comment.split('\n').filter((text) => text.includes('<script>'))) {
    // The name has a run of three backticks, so only a run of four closes the span.
    assert.match(line, /^- ````[^\n]*<script>alert\(1\)<\/script> ## heading - @grasdouble[^\n]*?```` — ``[^\n]+``$/);
    assert.equal(line.match(/`{4,}/g).length, 2);
  }
});

test('a project name cannot add a column to the table', () => {
  const results = fixture('flaky');
  results.config.projects[0].name = 'a|b';
  results.suites[0].suites[0].specs[0].tests[0].projectName = 'a|b';

  assert.ok(report('success', results).comment.includes('| `a\\|b` | 1 | 0 | 0 | 0 |'));
});

test('the duration is given for a failed run too, with a warning above the budget', () => {
  assert.match(
    report('failure', fixture('missing-snapshots')).comment,
    /Duration:\*\* 8 min 26 s, within the budget of 12 min/
  );
  assert.match(
    report('success', fixture('passed'), 60).comment,
    /⚠️ \*\*Duration:\*\* 8 min 4 s, above the budget of 1 min/
  );
});

test('a missing or truncated report file is read as no report', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lufa-test-report-'));
  try {
    const file = path.join(directory, 'results.json');
    assert.equal(readResults(file), undefined);
    writeFileSync(file, readFileSync(fixturePath('passed'), 'utf8').slice(0, 500));
    assert.equal(readResults(file), undefined);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('the command writes outputs that a test name cannot change', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'lufa-test-report-'));
  try {
    const output = path.join(directory, 'output');
    const { status, stdout } = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./test-report.mjs', import.meta.url)), fixturePath('hostile-names')],
      { env: { GITHUB_OUTPUT: output, TEST_OUTCOME: 'failure', RUN_URL }, encoding: 'utf8' }
    );
    assert.equal(status, 0);
    assert.doesNotMatch(stdout, /script|injected/, 'the log gets no text of a test: it could be a workflow command');

    const [, first, delimiter, body, rest] = readFileSync(output, 'utf8').match(
      /^([\s\S]*?)comment_body<<(\S+)\n([\s\S]*?)\n\2\n([\s\S]*)$/
    );
    assert.equal(first, 'status=failure\nvisual_diffs=0\n');
    assert.equal(rest, '');
    assert.match(delimiter, /[0-9a-f-]{36}$/);
    const { budgets } = JSON.parse(
      readFileSync(new URL('../../config/playwright-budgets.json', import.meta.url), 'utf8')
    );
    assert.equal(body, report('failure', fixture('hostile-names'), budgets.tests.max).comment);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
