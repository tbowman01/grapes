#!/usr/bin/env node
/**
 * Welcome first-time contributors on GitLab. Counterpart of the "Welcome New
 * Contributors" job in .github/workflows/onboarding.yml.
 *
 * GitLab CI cannot trigger on "issue opened", so there are two modes:
 *
 *   node scripts/gitlab-welcome.mjs mr
 *       Welcome the author of the current merge request. Runs in the MR
 *       pipeline, so it happens within seconds of opening.
 *   node scripts/gitlab-welcome.mjs issues [--since-days N]
 *       Welcome authors of issues opened in the last N days (default 2). Runs
 *       from the daily housekeeping schedule, so there is up to a day of lag.
 *
 * A contributor is "first-time" when the issue/MR is their only issue or merge
 * request in the project (same rule as the GitHub workflow). Each item is
 * welcomed at most once (an HTML marker in the note). First-timers also get
 * the `first-time-contributor` label.
 *
 * Merge requests from forks run without project CI/CD variables, so no token
 * is available and they are skipped; the daily issues run does not cover MRs.
 *
 * Exit codes: 0 done, 3 skipped (no token / not an MR pipeline), 1 error.
 */
import { GitLab } from './lib/gitlab-api.mjs';

export const MARKER = '<!-- grapes-hub:welcome -->';
export const LABEL = 'first-time-contributor';

/** @param {'issue'|'mr'} kind */
export function welcomeMessage(kind, { username, docsUrl, repoUrl }) {
  const docs = docsUrl.replace(/\/+$/, '');
  const goodFirst = `${repoUrl}/-/issues?label_name[]=good%20first%20issue`;
  const helpWanted = `${repoUrl}/-/issues?label_name[]=help%20wanted`;
  if (kind === 'issue') {
    return `${MARKER}
## 👋 Welcome to GRAPES Hub!

Thank you for opening your first issue, @${username}!

### What happens next?

1. ✅ A maintainer will review your issue
2. 🏷️ We'll add appropriate labels
3. 💬 We may ask for more information
4. 🚀 Once confirmed, it may be added to our roadmap

### Getting Started

- 📚 [Documentation](${docs}/)
- 🎯 [Quick Start Guide](${docs}/docs/getting-started/quick-start)
- 🗺️ [Roadmap](${docs}/docs/roadmap)
- 🤝 [Contributing Guide](${docs}/docs/contributing)

### Want to contribute?

- [Good First Issues](${goodFirst})
- [Help Wanted](${helpWanted})

Thanks again for your contribution! 🍇
`;
  }
  return `${MARKER}
## 🎉 Welcome to GRAPES Hub!

Thank you for your first merge request, @${username}!

### Checklist

- [ ] Code follows our style guide
- [ ] Tests have been added/updated
- [ ] Documentation has been updated
- [ ] All CI checks pass
- [ ] MR description clearly explains changes

### What happens next?

1. ✅ Automated checks will run (tests, linting, security scans)
2. 👀 A maintainer will review your code
3. 💬 We may request changes or ask questions
4. 🎯 Once approved, your MR will be merged!

### Helpful Resources

- 📚 [Contributing Guide](${docs}/docs/contributing)
- 🧪 [Running Tests](${docs}/docs/getting-started/quick-start)
- 🏗️ [Architecture Decisions](${docs}/docs/adr)

Thank you for contributing to GRAPES Hub! 🍇
`;
}

/** Docs site URL: explicit DOCS_SITE_URL, else the project's GitLab Pages URL. */
export function docsUrlFrom(env) {
  return env.DOCS_SITE_URL || env.CI_PAGES_URL || env.CI_PROJECT_URL || '';
}

async function authoredCount(gl, resource, authorId) {
  const { headers, data } = await gl.req('GET', gl.project(`/${resource}?author_id=${authorId}&scope=all&per_page=1`));
  const total = headers.get('x-total');
  // Header missing (very large result sets): assume not first-time rather than spam.
  return total === null ? Number.MAX_SAFE_INTEGER : Number(total) || data.length;
}

async function isFirstTime(gl, authorId) {
  const [issues, mrs] = await Promise.all([authoredCount(gl, 'issues', authorId), authoredCount(gl, 'merge_requests', authorId)]);
  return issues + mrs === 1;
}

async function welcome(gl, kind, iid, author, env) {
  const resource = kind === 'issue' ? 'issues' : 'merge_requests';
  const notes = await gl.list(gl.project(`/${resource}/${iid}/notes`));
  if (notes.some((n) => !n.system && typeof n.body === 'string' && n.body.startsWith(MARKER))) {
    console.log(`${kind} ${iid}: already welcomed`);
    return false;
  }
  if (!(await isFirstTime(gl, author.id))) {
    console.log(`${kind} ${iid}: @${author.username} is not a first-time contributor`);
    return false;
  }
  const body = welcomeMessage(kind, {
    username: author.username,
    docsUrl: docsUrlFrom(env),
    repoUrl: env.CI_PROJECT_URL,
  });
  await gl.req('POST', gl.project(`/${resource}/${iid}/notes`), { body });
  await gl.req('PUT', gl.project(`/${resource}/${iid}`), { add_labels: LABEL });
  console.log(`${kind} ${iid}: welcomed @${author.username}`);
  return true;
}

async function main() {
  const [mode, ...rest] = process.argv.slice(2);
  const env = process.env;
  if (mode !== 'mr' && mode !== 'issues') {
    console.error('usage: gitlab-welcome.mjs mr | issues [--since-days N]');
    return 1;
  }
  const gl = GitLab.fromEnv();
  if (!gl) {
    console.log('GITLAB_API_TOKEN is not set; skipping welcome (see docs/docs/platforms.md).');
    return 3;
  }
  if (mode === 'mr') {
    if (!env.CI_MERGE_REQUEST_IID) {
      console.log('Not a merge request pipeline; skipping.');
      return 3;
    }
    const { data: mr } = await gl.req('GET', gl.project(`/merge_requests/${env.CI_MERGE_REQUEST_IID}`));
    await welcome(gl, 'mr', mr.iid, mr.author, env);
    return 0;
  }
  const i = rest.indexOf('--since-days');
  const days = i >= 0 ? Number(rest[i + 1]) : 2;
  if (!Number.isFinite(days) || days <= 0) {
    console.error('--since-days must be a positive number');
    return 1;
  }
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const issues = await gl.list(gl.project(`/issues?state=opened&scope=all&created_after=${encodeURIComponent(since)}`));
  for (const issue of issues) await welcome(gl, 'issue', issue.iid, issue.author, env);
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      console.error(String(err.message ?? err));
      process.exit(1);
    },
  );
}
