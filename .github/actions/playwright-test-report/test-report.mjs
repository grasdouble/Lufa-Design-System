import console from 'node:console';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const MARKER = '<!-- playwright-ct-results -->';
const MAX_LISTED = 20;
const MAX_TEXT_LENGTH = 300;

const root = fileURLToPath(new URL('../../../', import.meta.url));
const defaultResultsFile = resolve(root, 'packages/design-system/playwright/test-results/results.json');
const budgetFile = resolve(root, '.github/config/playwright-budgets.json');

/** The JSON report of Playwright, or `undefined` when a crash left no file or only a part of it. */
export function readResults(file) {
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

/**
 * Text from the code of a pull request, as inline code on one line: Markdown, HTML, mentions and links have no effect in it.
 * The fence is longer than each run of backticks of the text, so that the text cannot close it.
 */
function inlineCode(text) {
  const line = stripVTControlCharacters(text)
    .replaceAll(/[\p{C}\s]+/gu, ' ')
    .trim();
  const characters = [...line];
  const short = characters.length > MAX_TEXT_LENGTH ? `${characters.slice(0, MAX_TEXT_LENGTH).join('')}…` : line;
  const longestRun = Math.max(0, ...(short.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longestRun + 1);
  const padding = short.startsWith('`') || short.endsWith('`') ? ' ' : '';
  return `${fence}${padding}${short}${padding}${fence}`;
}

const firstLine = (error) => (error?.message ?? 'Unknown error').split('\n')[0];

/** Same rule as the summary of Playwright: its JSON report counts a test that did not run as skipped. */
function outcomeOf({ status, expectedStatus, results }) {
  if (status !== 'skipped') return status;
  const ran = results.length > 0 && expectedStatus === 'skipped';
  return ran && !results.some((result) => result.status === 'interrupted') ? 'skipped' : 'notRun';
}

/**
 * One entry for each test of each project. A spec of the report merges the same test of every project, but its `ok` is
 * the one of the first project only. So a failure in another project is visible only in `tests`.
 */
function collectTests(suite, parents = []) {
  const own = (suite.specs ?? []).flatMap((spec) =>
    spec.tests.map((test) => {
      const errors = test.results.flatMap((result) => result.errors);
      return {
        project: test.projectName,
        name: [`[${test.projectName}]`, `${spec.file}:${spec.line}`, ...parents, spec.title].join(' › '),
        outcome: outcomeOf(test),
        error: test.results.at(-1)?.errors[0],
        hasVisualDifference: test.results.some(({ attachments }) =>
          attachments.some(({ name }) => name.endsWith('-diff.png'))
        ),
        hasMissingSnapshot: errors.some(({ message }) => message?.startsWith("Error: A snapshot doesn't exist")),
      };
    })
  );
  return [...own, ...(suite.suites ?? []).flatMap((child) => collectTests(child, [...parents, child.title]))];
}

function reasonOf({ hasVisualDifference, hasMissingSnapshot, error }) {
  if (hasVisualDifference) return 'visual difference';
  if (hasMissingSnapshot) return 'missing snapshot';
  return inlineCode(firstLine(error));
}

function list(items, format) {
  const lines = items.slice(0, MAX_LISTED).map((item) => `- ${format(item)}`);
  if (items.length > MAX_LISTED) lines.push(`- … and ${items.length - MAX_LISTED} more`);
  return lines.join('\n');
}

const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** Passed, failed, flaky and skipped tests, in this order. */
const countOutcomes = (tests) =>
  ['expected', 'unexpected', 'flaky', 'skipped'].map(
    (outcome) => tests.filter((test) => test.outcome === outcome).length
  );

function countsTable(projects, tests) {
  const rows = projects.map((project) => [
    // A table cell ends at a `|`, also inside inline code
    inlineCode(project).replaceAll('|', '\\|'),
    ...countOutcomes(tests.filter((test) => test.project === project)),
  ]);
  rows.push(['Total', ...countOutcomes(tests)].map((cell) => `**${cell}**`));
  return [
    '| Project | Passed | Failed | Flaky | Skipped |',
    '| --- | ---: | ---: | ---: | ---: |',
    ...rows.map((cells) => `| ${cells.join(' | ')} |`),
  ].join('\n');
}

function formatDuration(seconds) {
  const minutes = Math.floor(Math.round(seconds) / 60);
  const rest = Math.round(seconds) % 60;
  return [minutes && `${minutes} min`, (rest || !minutes) && `${rest} s`].filter(Boolean).join(' ');
}

function headingFor({ outcome, status, failed, flaky, hasResults }) {
  if (failed > 0) return `❌ ${plural(failed, 'test')} failed`;
  if (status === 'failure') return '❌ The test run failed';
  if (outcome === 'cancelled') return '⚠️ The test run was cancelled';
  if (status === 'not-run') return '⚠️ The tests did not run';
  if (!hasResults) return '✅ The tests passed';
  return flaky > 0 ? `✅ All tests passed, ${flaky} of them flaky` : '✅ All tests passed';
}

function explanationFor({ status, outcome, failed, hasResults }) {
  if (outcome === 'cancelled') return 'It stopped before its end, so its result is unknown.';
  if (status === 'not-run') return 'An earlier step failed, for instance the installation or the build.';
  if (!hasResults) return 'Playwright left no report that can be read, so there are no counts. See the log of the run.';
  if (status === 'failure' && failed === 0) return 'Playwright reports no failed test: the error is outside the tests.';
  return undefined;
}

function snapshotHelp(tests) {
  const different = tests.filter((test) => test.hasVisualDifference).length;
  const missing = tests.filter((test) => test.hasMissingSnapshot).length;
  if (different + missing === 0) return undefined;
  return [
    '### 📸 Snapshots\n',
    different > 0 && `- Visual differences: ${different}. Compare the images of the \`visual-diffs\` artifact.`,
    missing > 0 && `- Missing snapshots: ${missing}.`,
    '- If the change is intended, run `pnpm ds:playwright:update-snapshots` for the macOS snapshots, then add the `snapshot-update` label for the Linux ones.',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * The comment for the pull request, and the values that the workflow needs.
 *
 * `outcome` is the outcome of the test step: `success`, `failure`, `cancelled` or `skipped`. It decides the status, and the
 * report gives the details: without a report, a test run is never presented as more than what its outcome says.
 */
export function createTestReport({ outcome, results, budgetSeconds, runUrl }) {
  const tests = (results?.suites ?? []).flatMap((file) => collectTests(file));
  const withOutcome = (value) => tests.filter((test) => test.outcome === value);
  const failed = withOutcome('unexpected');
  const flaky = withOutcome('flaky');
  const notRun = withOutcome('notRun');
  const errors = results?.errors ?? [];

  let status = 'not-run';
  if (outcome === 'failure' || failed.length > 0) status = 'failure';
  else if (outcome === 'success') status = 'success';

  const state = { outcome, status, failed: failed.length, flaky: flaky.length, hasResults: results !== undefined };
  const duration = results?.stats?.duration / 1000;
  const isOverBudget = duration > budgetSeconds;

  const sections = [
    `${MARKER}\n## 🎭 Playwright Component Test Results`,
    `### ${headingFor(state)}`,
    explanationFor(state),
    tests.length > 0 &&
      countsTable(
        results.config.projects
          .map(({ name }) => name)
          .filter((project) => tests.some((test) => test.project === project)),
        tests
      ),
    notRun.length > 0 && `⚠️ ${plural(notRun.length, 'test')} did not run.`,
    duration >= 0 &&
      `${isOverBudget ? '⚠️' : '⏱️'} **Duration:** ${formatDuration(duration)}, ${isOverBudget ? 'above' : 'within'} the budget of ${formatDuration(budgetSeconds)}`,
    failed.length > 0 &&
      `### Failed tests\n\n${list(failed, (test) => `${inlineCode(test.name)} — ${reasonOf(test)}`)}`,
    flaky.length > 0 &&
      `### Flaky tests\n\nThey failed, then passed on a retry.\n\n${list(flaky, (test) => inlineCode(test.name))}`,
    errors.length > 0 && `### Errors outside the tests\n\n${list(errors, (error) => inlineCode(firstLine(error)))}`,
    snapshotHelp(tests),
    `---\n\n*📊 [View the run and its artifacts](${runUrl})*`,
  ];

  return {
    status,
    visualDiffs: tests.filter((test) => test.hasVisualDifference).length,
    counts: countOutcomes(tests),
    comment: sections.filter(Boolean).join('\n\n'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { TEST_OUTCOME: outcome, RUN_URL: runUrl, GITHUB_OUTPUT: outputFile } = process.env;
  // A report can only come from a test step that started
  const results = outcome === 'skipped' ? undefined : readResults(process.argv[2] ?? defaultResultsFile);
  const budgetSeconds = JSON.parse(readFileSync(budgetFile, 'utf8')).budgets.tests.max;
  const { status, visualDiffs, counts, comment } = createTestReport({ outcome, results, budgetSeconds, runUrl });
  const [passed, failed, flaky, skipped] = counts;

  // Only counts here: GitHub Actions would run a command found in the name of a test.
  console.log(`::notice::${status} - Passed: ${passed}, Failed: ${failed}, Flaky: ${flaky}, Skipped: ${skipped}`);
  if (outputFile) {
    // Nobody can guess the delimiter, so no text of a test can end the value and add another output.
    const delimiter = `comment_${randomUUID()}`;
    appendFileSync(
      outputFile,
      `status=${status}\nvisual_diffs=${visualDiffs}\ncomment_body<<${delimiter}\n${comment}\n${delimiter}\n`
    );
  } else {
    console.log(comment);
  }
}
