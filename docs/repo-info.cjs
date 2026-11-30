/**
 * Resolve repository links for the docs site in a provider-neutral way.
 *
 * Works on GitHub and GitLab (including self-hosted). Resolution order:
 *   1. REPO_URL              explicit override
 *   2. GitHub Actions        GITHUB_SERVER_URL + GITHUB_REPOSITORY
 *   3. GitLab CI             CI_PROJECT_URL
 *   4. upstream default      https://github.com/tbowman01/grapes
 *
 * Other overrides: GIT_PROVIDER (github|gitlab), DOCS_EDIT_BRANCH (default main).
 *
 * This is a CommonJS module with no dependencies so it can be unit-tested
 * with plain `node` (see docs/repo-info.test.cjs) and imported from the ESM
 * Docusaurus config.
 */

const DEFAULT_REPO_URL = 'https://github.com/tbowman01/grapes';

function detectProvider(env, repoUrl) {
  if (env.GIT_PROVIDER) return env.GIT_PROVIDER.toLowerCase();
  if (env.GITLAB_CI === 'true') return 'gitlab';
  if (env.GITHUB_ACTIONS === 'true') return 'github';
  try {
    const host = new URL(repoUrl).hostname;
    if (host.includes('gitlab')) return 'gitlab';
    if (host.includes('github')) return 'github';
  } catch {
    /* fall through */
  }
  return 'unknown';
}

function getRepoInfo(env = process.env) {
  let repoUrl = env.REPO_URL;
  if (!repoUrl && env.GITHUB_ACTIONS === 'true' && env.GITHUB_REPOSITORY) {
    repoUrl = `${env.GITHUB_SERVER_URL || 'https://github.com'}/${env.GITHUB_REPOSITORY}`;
  }
  if (!repoUrl && env.CI_PROJECT_URL) repoUrl = env.CI_PROJECT_URL;
  repoUrl = (repoUrl || DEFAULT_REPO_URL).replace(/\/+$/, '').replace(/\.git$/, '');

  const provider = detectProvider(env, repoUrl);
  const branch = env.DOCS_EDIT_BRANCH || 'main';
  // GitLab puts UI routes under /-/, GitHub does not.
  const route = provider === 'gitlab' ? '/-' : '';

  return {
    provider,
    label: provider === 'gitlab' ? 'GitLab' : provider === 'github' ? 'GitHub' : 'Repository',
    repoUrl,
    issuesUrl: `${repoUrl}${route}/issues`,
    // GitHub Discussions has no GitLab equivalent; null means "don't render".
    discussionsUrl: provider === 'github' ? `${repoUrl}/discussions` : null,
    editUrl: `${repoUrl}${route}/tree/${branch}/docs/`,
    // Prefix for linking to a file in the repo (outside the docs site), e.g. `${blobUrl}.adr/0001-x.md`.
    blobUrl: `${repoUrl}${route}/blob/${branch}/`,
  };
}

module.exports = { getRepoInfo, DEFAULT_REPO_URL };
