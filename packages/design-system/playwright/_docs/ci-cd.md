# CI/CD

Tests run automatically on:

- Pull requests (opened, synchronized, reopened, labeled)
- Pushes to the main branch
- Manual runs (`workflow_dispatch`)

## Duration

The job runs the four projects with four workers, one for each CPU of the GitHub runner. Measured in December 2026: about 11 minutes for the tests, about 12 for the whole job. `timeout-minutes` stops the job after 30. Above the budget of 720 seconds in `.github/config/playwright-budgets.json`, the comment on the pull request shows a warning, but the job does not fail.

`Playwright Component Tests` is a required check. A matrix or shards would change its name and block every merge.

## Comment on the Pull Request

`.github/actions/playwright-test-report/` reads `test-results/results.json` and writes the comment:

- The passed, failed, flaky and skipped tests of each browser project. A test counts once for each project that runs it, as in the summary of Playwright
- The duration that Playwright reports, also when tests fail
- The names of the failed and flaky tests, 20 at most, with the reason of each failure
- What to do about visual differences and missing snapshots

When an earlier step fails, the comment says that the tests did not run. When Playwright leaves no report, it gives no counts.

The comment never decides the result of the job: only the outcome of the test step does. A pull request with the `snapshot-update` label gets the comment of the [snapshot job](./snapshot-update.md) instead.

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
