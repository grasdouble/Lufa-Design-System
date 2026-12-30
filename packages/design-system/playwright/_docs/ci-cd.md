# CI/CD

Tests run automatically on:

- Pull requests (opened, synchronized, reopened)
- Pushes to the main branch
- Manual runs (`workflow_dispatch`)

A new push to a pull request cancels its previous run.

## Jobs

| Job                                             | Role                                                              |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| `Tests (chromium)`                              | `chromium-light` and `chromium-dark`                              |
| `Tests (firefox)`, `Tests (webkit)`             | The project of the browser                                        |
| `Playwright Component Tests`, after all of them | Merges their blob reports, comments the pull request, and decides |

`Playwright Component Tests` is the required check. Keep its name, and keep `if: always()`: GitHub counts a skipped job as passed. A new Playwright project must be added to the matrix, which `pnpm test:ci-playwright` checks.

## Duration

Each browser job runs with four workers, one for each CPU of the GitHub runner. `timeout-minutes` stops it after 30. Above the budget of 360 seconds in `.github/config/playwright-budgets.json`, the comment on the pull request shows a warning, but the job does not fail.

The duration goes from the first test job that starts to the last one that ends. After **Re-run failed jobs**, it also counts the time between the two attempts.

## Comment on the Pull Request

`.github/actions/playwright-test-report/` reads `test-results/results.json` and writes the comment:

- The passed, failed, flaky and skipped tests of each browser project. A test counts once for each project that runs it, as in the summary of Playwright
- The duration that Playwright reports, also when tests fail
- The names of the failed and flaky tests, 20 at most, with the reason of each failure
- What to do about visual differences and missing snapshots

When an earlier step fails, the comment says that the tests did not run. When Playwright leaves no report, it gives no counts.

The comment never decides the result of the job: only the result of the test jobs does. A pull request with the `snapshot-update` label gets the comment of the [snapshot job](./snapshot-update.md) instead.

The `playwright-html-report` artifact has the report of all browsers. A failed browser job also uploads its traces and screenshots as `playwright-failures-<browser>`.

To read the report of a run on your machine, download the `playwright-test-results` artifact:

```bash
gh run download <run-id> --name playwright-test-results --dir /tmp/test-results
TEST_OUTCOME=failure node .github/actions/playwright-test-report/test-report.mjs /tmp/test-results/results.json
```

`pnpm test:playwright-report`, from the root, runs its tests. The `Check-lint` job runs them on each pull request.

## Parallel Workers

With several workers, a test must not depend on the speed of the machine:

- Wait for a state with `expect(...)` or `expect.poll(...)`. A fixed wait only proves that nothing happens.
- Freeze the time with `page.clock`, or end an animation from the test, instead of acting before it ends.
- `mount` returns once React has rendered the component and run its effects (see `playwright/index.tsx`).
