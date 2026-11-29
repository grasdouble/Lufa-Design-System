import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mergeDependabotPullRequest } from './dependabot-merge.mjs';

const owner = 'grasdouble';
const repo = 'Lufa-Design-System';
const repository = { owner, repo };
const sha = 'checked-revision';
const ciNames = ['Check-lint', 'validate-changesets', 'DS Packages CI', 'Playwright Component Tests'];
const checkRuns = ciNames.map((name) => ({
  name,
  app: { id: 15368 },
  head_sha: sha,
  status: 'completed',
  conclusion: 'success',
}));
const acceptedReview = {
  author: { id: 'BOT_kgDOFZnlZg' },
  authorCanPushToRepository: true,
  state: 'APPROVED',
  commit: { oid: sha },
};

function githubFixture({
  approval = acceptedReview,
  checks = checkRuns,
  decision = 'APPROVED',
  head = sha,
  protection = true,
  newerHead = false,
  ref = 'dependabot/npm_and_yarn/updates',
} = {}) {
  const calls = [];
  const pr = {
    number: 112,
    state: 'open',
    draft: false,
    user: { login: 'dependabot[bot]' },
    head: { ref, sha, repo: { full_name: `${owner}/${repo}` } },
    base: { ref: 'main' },
  };
  const listPulls = async () => [pr];
  const listChecks = async () => checks;
  const github = {
    paginate: async (method) => {
      if (method === listPulls) return listPulls();
      if (method === listChecks) return listChecks();
      return [
        {
          type: 'pull_request',
          parameters: {
            required_approving_review_count: 1,
            require_last_push_approval: true,
            dismiss_stale_reviews_on_push: true,
            required_review_thread_resolution: true,
          },
        },
        {
          type: 'required_status_checks',
          parameters: {
            strict_required_status_checks_policy: protection,
            required_status_checks: ciNames.map((context) => ({ context, integration_id: 15368 })),
          },
        },
      ];
    },
    graphql: async () => ({
      repository: {
        pullRequest: {
          headRefOid: head,
          reviewDecision: decision,
          mergeStateStatus: 'CLEAN',
          latestOpinionatedReviews: { nodes: [approval] },
        },
      },
    }),
    rest: {
      pulls: {
        list: listPulls,
        get: async () => ({ data: newerHead ? { ...pr, head: { ...pr.head, sha: 'new-revision' } } : pr }),
        merge: async (args) => {
          calls.push(args);
          return { data: { merged: true, sha: 'squash-commit' } };
        },
      },
      checks: { listForRef: listChecks },
    },
  };
  return { github, calls };
}

test('squashes only the revision reviewed by the app and validated by all four checks', async () => {
  const { github, calls } = githubFixture();
  assert.equal(await mergeDependabotPullRequest(github, repository), 'squash-commit');
  assert.deepEqual(calls, [{ ...repository, pull_number: 112, sha, merge_method: 'squash' }]);
});

test('merges an Actions update only with a counted app approval and successful package CI', async () => {
  const ref = 'dependabot/github_actions/updates';
  const eligible = githubFixture({ ref });
  assert.equal(await mergeDependabotPullRequest(eligible.github, repository), 'squash-commit');
  assert.deepEqual(eligible.calls, [{ ...repository, pull_number: 112, sha, merge_method: 'squash' }]);

  const skippedPackageCi = checkRuns.map((check) =>
    check.name === 'DS Packages CI' ? { ...check, conclusion: 'skipped' } : check
  );

  for (const options of [
    { ref, approval: { ...acceptedReview, author: { id: 'another-actor' } } },
    { ref, checks: skippedPackageCi },
    { ref: 'dependabot/docker/updates' },
  ]) {
    const { github, calls } = githubFixture(options);
    assert.equal(await mergeDependabotPullRequest(github, repository), undefined);
    assert.deepEqual(calls, []);
  }
});

test('leaves the PR open if GitHub did not count an approval on the current revision', async () => {
  for (const options of [
    { approval: { ...acceptedReview, author: { id: 'another-actor' } } },
    { approval: { ...acceptedReview, authorCanPushToRepository: false } },
    { approval: { ...acceptedReview, commit: { oid: 'old' } } },
    { newerHead: true },
    { decision: 'REVIEW_REQUIRED' },
  ]) {
    const { github, calls } = githubFixture(options);
    assert.equal(await mergeDependabotPullRequest(github, repository), undefined);
    assert.deepEqual(calls, []);
  }
});

test('does not merge when either Design System check is missing, stale, or skipped', async () => {
  for (const checks of [
    checkRuns.slice(0, 2),
    [...checkRuns.slice(0, 3), { ...checkRuns[3], head_sha: 'old' }],
    [...checkRuns.slice(0, 2), { ...checkRuns[2], conclusion: 'skipped' }, checkRuns[3]],
  ]) {
    const { github, calls } = githubFixture({ checks });
    assert.equal(await mergeDependabotPullRequest(github, repository), undefined);
    assert.deepEqual(calls, []);
  }
});

test('fails closed if GitHub no longer enforces the required CI on an up-to-date branch', async () => {
  const { github, calls } = githubFixture({ protection: false });
  await assert.rejects(mergeDependabotPullRequest(github, repository), /branch protection/);
  assert.deepEqual(calls, []);
});
