const reviewerId = 'BOT_kgDOFZnlZg';
const actionsAppId = 15368;
const requiredChecks = ['Check-lint', 'validate-changesets', 'DS Packages CI', 'Playwright Component Tests'];

const reviewQuery = `query ($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      headRefOid
      reviewDecision
      mergeStateStatus
      latestOpinionatedReviews(first: 100) {
        nodes {
          state
          authorCanPushToRepository
          author { ... on Bot { id } }
          commit { oid }
        }
      }
    }
  }
}`;

function isTarget(pr, repository) {
  return (
    pr.state === 'open' &&
    !pr.draft &&
    pr.user?.login === 'dependabot[bot]' &&
    pr.base.ref === 'main' &&
    pr.head.repo?.full_name === `${repository.owner}/${repository.repo}` &&
    /^dependabot\/(?:npm_and_yarn|github_actions)\//.test(pr.head.ref)
  );
}

function hasProtection(rules) {
  const review = rules.some(
    ({ type, parameters }) =>
      type === 'pull_request' &&
      parameters.required_approving_review_count > 0 &&
      parameters.require_last_push_approval &&
      parameters.dismiss_stale_reviews_on_push &&
      parameters.required_review_thread_resolution
  );
  const checks = rules
    .filter(
      ({ type, parameters }) => type === 'required_status_checks' && parameters.strict_required_status_checks_policy
    )
    .flatMap(({ parameters }) => parameters.required_status_checks);
  return (
    review &&
    requiredChecks.every((name) =>
      checks.some(({ context, integration_id }) => context === name && integration_id === actionsAppId)
    )
  );
}

export async function mergeDependabotPullRequest(github, repository) {
  const rules = await github.paginate('GET /repos/{owner}/{repo}/rules/branches/{branch}', {
    ...repository,
    branch: 'main',
    per_page: 100,
  });
  if (!hasProtection(rules)) throw new Error('Expected Design System branch protection is not active');

  const pulls = await github.paginate(github.rest.pulls.list, {
    ...repository,
    state: 'open',
    base: 'main',
    per_page: 100,
  });
  for (const pull of pulls) {
    if (!isTarget(pull, repository)) continue;

    const sha = pull.head.sha;
    const {
      repository: { pullRequest },
    } = await github.graphql(reviewQuery, {
      ...repository,
      number: pull.number,
      headers: { 'X-Github-Next-Global-ID': '1' },
    });
    if (
      pullRequest?.headRefOid !== sha ||
      pullRequest.reviewDecision !== 'APPROVED' ||
      pullRequest.mergeStateStatus !== 'CLEAN'
    )
      continue;

    // The central app owns dependency eligibility; its review must refer to this head.
    const approved = pullRequest.latestOpinionatedReviews.nodes.some(
      (review) =>
        review.state === 'APPROVED' &&
        review.authorCanPushToRepository &&
        review.author?.id === reviewerId &&
        review.commit?.oid === sha
    );
    if (!approved) continue;

    const checks = await github.paginate(github.rest.checks.listForRef, {
      ...repository,
      ref: sha,
      filter: 'latest',
      per_page: 100,
    });
    const passed = requiredChecks.every((name) => {
      const check = checks.find((entry) => entry.name === name && entry.app?.id === actionsAppId);
      return check?.head_sha === sha && check.status === 'completed' && check.conclusion === 'success';
    });
    if (!passed) continue;

    const request = { ...repository, pull_number: pull.number };
    const { data: current } = await github.rest.pulls.get(request);
    if (!isTarget(current, repository) || current.head.sha !== sha) continue;

    const { data: result } = await github.rest.pulls.merge({ ...request, sha, merge_method: 'squash' });
    if (result.merged !== true || !result.sha) throw new Error(`GitHub did not merge PR #${pull.number}`);
    return result.sha;
  }
}
