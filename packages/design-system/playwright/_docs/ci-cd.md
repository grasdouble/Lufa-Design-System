# CI/CD

Tests run automatically on:

- Pull requests (opened, synchronized, reopened, labeled)
- Pushes to the main branch
- Manual runs (`workflow_dispatch`)

## Duration

The job runs the four projects with four workers, one for each CPU of the GitHub runner. Measured in December 2026: about 11 minutes for the tests, about 12 for the whole job. `timeout-minutes` stops the job after 30. Above the budget of 720 seconds in `.github/config/playwright-budgets.json`, the comment on the pull request shows a warning, but the job does not fail.

`Playwright Component Tests` is a required check. A matrix or shards would change its name and block every merge.

With several workers, a test must not depend on the speed of the machine:

- Wait for a state with `expect(...)` or `expect.poll(...)`. A fixed wait only proves that nothing happens.
- Freeze the time with `page.clock`, or end an animation from the test, instead of acting before it ends.
- `mount` returns once React has rendered the component and run its effects (see `playwright/index.tsx`).
