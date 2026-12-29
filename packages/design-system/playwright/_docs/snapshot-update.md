# GitHub Actions: Automated Linux Snapshot Updates

This guide explains how to use the GitHub Actions workflow to automatically update Linux Playwright snapshots via a PR label.

## Quick Start

```bash
# 1. Create your PR
gh pr create --title "Add new component"

# 2. Add the snapshot-update label
gh pr edit --add-label snapshot-update

# 3. Wait for the workflow to complete
# 4. Pull the changes
git pull

# 5. Merge when tests pass
```

## How It Works

### Workflow Orchestration

When you add the `snapshot-update` label to a PR, the following sequence occurs:

```mermaid
sequenceDiagram
    participant User
    participant GitHub
    participant UpdateJob as update-linux-snapshots job
    participant TestJob as playwright-component-tests job

    User->>GitHub: Add 'snapshot-update' label
    GitHub->>UpdateJob: ✅ Trigger (label detected)
    GitHub->>TestJob: ⏭️ Skip (event of this label)

    UpdateJob->>UpdateJob: Generate Linux snapshots
    UpdateJob->>UpdateJob: Compress with oxipng
    UpdateJob->>GitHub: Push commit
    UpdateJob->>GitHub: Trigger workflow_dispatch
    UpdateJob->>GitHub: Comment on PR
    UpdateJob->>GitHub: Remove 'snapshot-update' label

    GitHub->>TestJob: ✅ Trigger (workflow_dispatch)
    TestJob->>TestJob: Run tests with new snapshots
    TestJob->>GitHub: Report results
```

### Key Features

1. **Smart Job Orchestration**
   - When label is added: Test job is **skipped**, update job runs
   - After snapshots committed: Test job is **automatically triggered**

2. **Automatic Re-triggering**
   - Uses `workflow_dispatch` to trigger tests after commit
   - Requires `actions: write` permission
   - A failure of the trigger does not fail the job

3. **Label Management**
   - Label is automatically removed after workflow completes
   - Prevents accidental re-triggers
   - Works even if workflow fails

## Detailed Workflow

### Step 1: Create Your PR

```bash
git checkout -b feature/my-component
git add .
git commit -m "feat: add new component"
git push -u origin feature/my-component
gh pr create --title "Add new component" --body "Description here"
```

### Step 2: Add the Label

**Via GitHub CLI:**

```bash
gh pr edit --add-label snapshot-update
```

**Via GitHub UI:**

1. Go to your PR page
2. Click "Labels" in the right sidebar
3. Select `snapshot-update`

### Step 3: Monitor Workflow

**Via GitHub CLI:**

```bash
# Watch workflow runs
gh run watch

# List recent runs
gh run list --workflow="DS:Tools:Playwright:Component-Tests"
```

**Via GitHub UI:**

1. Go to the "Actions" tab
2. Find the "DS:Tools:Playwright:Component-Tests" workflow
3. Look for runs with your PR number

### Step 4: Review Results

The workflow will comment on your PR with the results:

#### Success Comment:

```
✅ Linux snapshots have been updated and compressed!

**Changes:**
- Updated Linux snapshots in `packages/design-system/playwright/__snapshots__/`
- Compressed snapshots using oxipng (level 6)
- Committed with message: "test: update Linux snapshots (automated)"
- New commit SHA: `abc123...`

**Next steps:**
1. ✅ Workflow has been triggered to run tests on updated snapshots
2. Pull the latest changes: `git pull`
3. Review the snapshot changes in the "Files changed" tab
4. Merge when tests pass

_The `snapshot-update` label has been automatically removed._
```

The text of the comment says level 6, but `compress-snapshots-manual.sh` uses level 3.

#### No Changes Comment:

```
ℹ️ No snapshot changes detected.

The existing Linux snapshots are already up to date.

_The `snapshot-update` label has been automatically removed._
```

### Step 5: Pull Changes and Merge

```bash
# Pull the automated commit
git pull

# Review the snapshot changes
git log -1 --stat

# Merge when tests pass
gh pr merge --squash
```

## Workflow Configuration

### Triggers

The workflow runs on:

```yaml
on:
  pull_request:
    types: [opened, synchronize, reopened, labeled]
  push:
    branches:
      - main
  workflow_dispatch:
    inputs:
      pr_number:
        description: 'PR number to test'
        required: false
        type: number
```

### Jobs

#### `playwright-component-tests`

**Purpose**: Run Playwright component tests

**Runs when**:

- PR opened, synchronized, or reopened
- Push to main branch
- Workflow manually dispatched
- **SKIPS** the event that adds the `snapshot-update` label

**Condition**:

```yaml
if: |
  !(github.event_name == 'pull_request' && 
    github.event.action == 'labeled' && 
    github.event.label.name == 'snapshot-update')
```

#### `update-linux-snapshots`

**Purpose**: Generate and commit Linux snapshots

**Runs when**:

- PR has the `snapshot-update` label, for each event of the triggers above

**Condition**:

```yaml
if: github.event_name == 'pull_request' &&
  contains(github.event.pull_request.labels.*.name, 'snapshot-update')
```

**Timeout**: 60 minutes

**Steps** (see `.github/workflows/ds-tools-playwright-ct.yml` for the exact commands):

1. Checkout PR branch and configure the bot Git user
2. Set up Node.js and pnpm, then `pnpm install --frozen-lockfile`
3. Build the design system (storybook and docusaurus skipped)
4. Install Playwright browsers
5. Run `test-ct --update-snapshots=all`
6. Install Rust and `oxipng` if missing, then run `pnpm ds:playwright:compress-snapshots`
7. Commit and push changes
8. **Trigger test workflow via `workflow_dispatch`**
9. Comment on PR with results
10. Remove `snapshot-update` label

### Permissions

```yaml
permissions:
  contents: write # Push snapshot updates
  packages: read # Install packages
  pull-requests: write # Comment on PR
  actions: write # Trigger workflow_dispatch
```

## Troubleshooting

### Issue: Workflow Doesn't Trigger

**Check**:

```bash
# Verify label exists in repository
gh label list | grep snapshot-update

# Verify workflow file is valid
gh workflow list | grep Playwright
```

**Solution**:

```bash
# Create label if missing
gh label create snapshot-update \
  --description "Trigger automated Linux snapshot updates" \
  --color "0E8A16"

# Enable workflow if disabled
gh workflow enable "DS:Tools:Playwright:Component-Tests"
```

### Issue: Tests Don't Run After Snapshot Commit

**Symptoms**: Snapshots are committed but tests don't run automatically

**Cause**: `workflow_dispatch` trigger failed or `actions: write` permission missing

**Check Logs**:

```bash
gh run list --workflow="DS:Tools:Playwright:Component-Tests" --limit 5
gh run view <run-id> --log
```

**Manual Trigger**:

```bash
# Trigger tests manually
gh workflow run "DS:Tools:Playwright:Component-Tests" --ref <your-branch>
```

### Issue: Permission Denied on Push

**Symptoms**: Workflow fails with "Permission denied" when pushing

**Cause**: Repository settings may restrict GitHub Actions from pushing

**Solution**:

1. Go to repository Settings → Actions → General
2. Under "Workflow permissions", select "Read and write permissions"
3. Check "Allow GitHub Actions to create and approve pull requests"
4. Save changes
5. Re-run the workflow

### Issue: Tests Fail on New Snapshots

**Symptoms**: Tests run but fail after snapshots are committed

**Possible Causes**:

1. **Component changed**: Snapshots don't match new component design
2. **Non-deterministic rendering**: Component renders differently each time
3. **Missing dependencies**: Component requires specific setup

**Debug Steps**:

```bash
# Pull the snapshots locally
git pull

# Run tests in UI mode to inspect
pnpm ds:playwright:ui

# Check specific test
pnpm --filter @grasdouble/lufa_design-system-playwright test-ct MyComponent.spec.tsx

# Generate snapshots locally for comparison
pnpm ds:playwright:update-snapshots
```

### Issue: Label Not Removed

**Symptoms**: Label stays on PR after workflow completes

**Cause**: Label removal step failed (non-blocking)

**Manual Removal**:

```bash
gh pr edit --remove-label snapshot-update
```

### Issue: Workflow Runs Twice

**Symptoms**: Two workflow runs triggered when adding label

**Expected Behavior**: This is normal!

1. First run: `update-linux-snapshots` (test job skipped)
2. Second run: `playwright-component-tests` (after snapshots committed)

**Not an issue**: This is the intended behavior to ensure tests run with updated snapshots.

## Advanced Usage

### Manual Workflow Trigger

Trigger the workflow manually without a label:

```bash
gh workflow run "DS:Tools:Playwright:Component-Tests" \
  --ref your-branch \
  --field pr_number=123
```

### Check Workflow Status

```bash
# Watch live
gh run watch

# List runs for specific PR
gh pr checks <pr-number>

# View specific run
gh run view <run-id> --web
```

### Download Artifacts on Failure

```bash
# Download the artifacts of a run
gh run download <run-id>
```

### Re-run Failed Workflow

```bash
# Re-run entire workflow
gh run rerun <run-id>

# Re-run only failed jobs
gh run rerun <run-id> --failed
```

## Workflow Comparison

### Label Method vs Docker Method

| Aspect          | Label Method                    | Docker Script                                             |
| --------------- | ------------------------------- | --------------------------------------------------------- |
| **Setup**       | None                            | Docker, pnpm, `oxipng`                                    |
| **Where**       | GitHub Actions                  | Local machine                                             |
| **Starts**      | When the label is added to a PR | With a command                                            |
| **Compression** | Done by the job                 | [To run by hand](./docker-linux-snapshots.md#compression) |
| **Commit**      | Pushed by the job               | Yours                                                     |

## Best Practices

### 1. Don't Add Label for Every Commit

```bash
# ✅ Good: Only when you need Linux snapshots
git commit -m "feat: new component"
git push
# Later, when ready:
gh pr edit --add-label snapshot-update

# ❌ Bad: Adding label for every commit
git commit && git push && gh pr edit --add-label snapshot-update
```

### 2. Review Snapshot Changes

```bash
# Always review what changed
git pull
git log -1 --stat
git diff HEAD~1 -- packages/design-system/playwright/__snapshots__/
```

### 3. Update Local Snapshots First

```bash
# ✅ Good: Update macOS snapshots locally
pnpm ds:playwright:update-snapshots
git add .
git commit -m "test: update snapshots"
git push
# Then trigger Linux snapshots
gh pr edit --add-label snapshot-update

# ❌ Bad: Skipping local snapshot updates
# (the macOS snapshots stay out of date)
```

### 4. Let the Workflow Finish

```bash
# ✅ Good: Add label once, let workflow complete
gh pr edit --add-label snapshot-update
# Wait for workflow...

# ❌ Bad: Repeatedly adding/removing label
gh pr edit --add-label snapshot-update
gh pr edit --remove-label snapshot-update
gh pr edit --add-label snapshot-update  # Confusing!
```

## Security Considerations

### Workflow Permissions

The workflow requires specific permissions:

- `contents: write` - Needed to push snapshot commits
- `packages: read` - Needed to install packages
- `pull-requests: write` - Needed to comment on PR
- `actions: write` - Needed to trigger follow-up workflow

These are set on the `update-linux-snapshots` job only and don't affect repository permissions.

### Automated Commits

Commits are made by `github-actions[bot]`:

```
Author: github-actions[bot] <github-actions[bot]@users.noreply.github.com>
```

The job creates them with `git commit`, without a signature.

### Token Scope

`GITHUB_TOKEN` is provided by GitHub Actions, with the permissions of the job. No manual token configuration needed.

## Related Documentation

- [Playwright README](../README.md) - Commands, projects, and focused snapshot guides
- [Docker Linux Snapshots](./docker-linux-snapshots.md) - Local Docker method
- [Snapshot compression script](../scripts/compress-snapshots-manual.sh)

## FAQ

**Q: How long does the workflow take?**  
A: The snapshot job runs first, then the test job runs the whole suite again. The test job took about 12 minutes in the measured run (see `ci-cd.md`).

**Q: Can I cancel the workflow?**  
A: Yes, use `gh run cancel <run-id>` or cancel in GitHub UI. The label will still be removed.

**Q: Will this work for a pull request from a fork?**  
A: No. The job pushes to a branch of this repository, and the token of a fork cannot write.

**Q: Can I use this for multiple PRs simultaneously?**  
A: Yes, each PR's workflow runs independently.

**Q: What if I push new commits while the workflow is running?**  
A: The push of the job is rejected when the branch has a newer commit. Add the label again.

**Q: Does this use GitHub Actions minutes?**  
A: Yes, two jobs run per snapshot update. Check your repository's Actions usage.

**Q: Can I customize the commit message?**  
A: Currently no, but you can modify the workflow file to change it.

**Q: Why skip tests when adding the label?**  
A: They would run on the old snapshots. After snapshots are committed, tests run automatically.

**Q: What if the workflow_dispatch trigger fails?**  
A: Non-critical - tests will still run on the next push or PR sync. The workflow logs a warning but doesn't fail.

---

**Need help?** Check the [troubleshooting](#troubleshooting) section or open an issue.
