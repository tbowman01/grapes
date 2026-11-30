// Run with: node docs/repo-info.test.cjs
const assert = require('node:assert/strict');
const { getRepoInfo, DEFAULT_REPO_URL } = require('./repo-info.cjs');

// Local build: unchanged from the original GitHub-only behaviour.
let r = getRepoInfo({});
assert.equal(r.repoUrl, DEFAULT_REPO_URL);
assert.equal(r.provider, 'github');
assert.equal(r.editUrl, 'https://github.com/tbowman01/grapes/tree/main/docs/');
assert.equal(r.issuesUrl, 'https://github.com/tbowman01/grapes/issues');
assert.equal(r.discussionsUrl, 'https://github.com/tbowman01/grapes/discussions');
assert.equal(r.blobUrl, 'https://github.com/tbowman01/grapes/blob/main/');

// GitHub Actions.
r = getRepoInfo({ GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'acme/grapes', GITHUB_SERVER_URL: 'https://github.com' });
assert.equal(r.repoUrl, 'https://github.com/acme/grapes');
assert.equal(r.provider, 'github');

// GitLab CI, including a subgroup.
r = getRepoInfo({ GITLAB_CI: 'true', CI_PROJECT_URL: 'https://gitlab.com/acme/sub/grapes' });
assert.equal(r.provider, 'gitlab');
assert.equal(r.label, 'GitLab');
assert.equal(r.editUrl, 'https://gitlab.com/acme/sub/grapes/-/tree/main/docs/');
assert.equal(r.issuesUrl, 'https://gitlab.com/acme/sub/grapes/-/issues');
assert.equal(r.discussionsUrl, null);
assert.equal(r.blobUrl, 'https://gitlab.com/acme/sub/grapes/-/blob/main/');

// Explicit override, trailing slash and .git suffix, self-hosted host, custom branch.
r = getRepoInfo({ REPO_URL: 'https://gitlab.example.com/team/grapes.git/', DOCS_EDIT_BRANCH: 'develop' });
assert.equal(r.repoUrl, 'https://gitlab.example.com/team/grapes');
assert.equal(r.provider, 'gitlab');
assert.equal(r.editUrl, 'https://gitlab.example.com/team/grapes/-/tree/develop/docs/');
assert.equal(r.blobUrl, 'https://gitlab.example.com/team/grapes/-/blob/develop/');

// Unknown host needs an explicit provider to get GitLab routes.
assert.equal(getRepoInfo({ REPO_URL: 'https://git.corp.io/a/b' }).provider, 'unknown');
assert.equal(getRepoInfo({ REPO_URL: 'https://git.corp.io/a/b', GIT_PROVIDER: 'GitLab' }).issuesUrl, 'https://git.corp.io/a/b/-/issues');

console.log('repo-info: all assertions passed');
