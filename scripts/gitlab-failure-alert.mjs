#!/usr/bin/env node
/**
 * Report a failed GitLab pipeline. Counterpart of
 * .github/workflows/workflow-failure-alert.yml, run from a `.post` job that
 * only executes when an earlier job failed.
 *
 *   - On the default branch: opens an issue (deduplicated per commit).
 *   - On merge request pipelines: writes failure-report.md so the CI job can
 *     post it as a sticky MR comment via gitlab-mr-comment.mjs.
 *
 * Jobs marked allow_failure are ignored. The report is written to
 * failure-report.md (override with FAILURE_REPORT_FILE).
 *
 * Exit codes: 0 done / nothing to report, 3 skipped (no token), 1 error.
 */
import { writeFileSync } from 'node:fs';
import { GitLab } from './lib/gitlab-api.mjs';

export const ISSUE_LABELS = 'workflow-failure,bug,priority: high';

/** @param {{id:number,name:string,stage:string,web_url:string}[]} jobs */
export function buildReport(jobs, env) {
  const sha = (env.CI_COMMIT_SHA ?? '').slice(0, 7);
  const ref = env.CI_COMMIT_REF_NAME ?? env.CI_COMMIT_BRANCH ?? 'unknown';
  const rows = jobs.map((j) => `- \`${j.name}\` (stage \`${j.stage}\`): ${j.web_url}`).join('\n');
  const title = `🚨 Pipeline Failure: ${jobs.map((j) => j.name).join(', ')}`.slice(0, 200);
  const body = `## Pipeline Failure Report

**Pipeline:** ${env.CI_PIPELINE_URL}
**Ref:** \`${ref}\`
**Commit:** \`${sha}\`
**Time:** ${new Date().toISOString()}

### Failed jobs

${rows}

### Action Required

1. Review the job logs linked above
2. Identify the root cause and push a fix
3. Close this issue once resolved

---
*Created automatically by scripts/gitlab-failure-alert.mjs.*
`;
  return { title, body, sha };
}

async function main() {
  const gl = GitLab.fromEnv();
  if (!gl) {
    console.log('GITLAB_API_TOKEN is not set; skipping failure alert (see docs/docs/platforms.md).');
    return 3;
  }
  const env = process.env;
  const all = await gl.list(`${gl.project(`/pipelines/${env.CI_PIPELINE_ID}/jobs`)}?scope[]=failed`);
  const failed = all.filter((j) => !j.allow_failure);
  if (failed.length === 0) {
    console.log('No blocking job failures; nothing to report.');
    return 0;
  }

  const { title, body, sha } = buildReport(failed, env);
  const file = env.FAILURE_REPORT_FILE ?? 'failure-report.md';
  writeFileSync(file, body);
  console.log(`Wrote ${file} (${failed.length} failed job(s))`);

  const onDefaultBranch = env.CI_COMMIT_BRANCH && env.CI_COMMIT_BRANCH === env.CI_DEFAULT_BRANCH;
  if (!onDefaultBranch) return 0;

  // Deduplicate: skip if an open workflow-failure issue already mentions this commit.
  const q = `/issues?state=opened&labels=workflow-failure&in=description&search=${encodeURIComponent(sha)}`;
  const existing = await gl.list(gl.project(q));
  if (existing.length > 0) {
    console.log(`Issue already open for ${sha}: ${existing[0].web_url}`);
    return 0;
  }
  const { data } = await gl.req('POST', gl.project('/issues'), { title, description: body, labels: ISSUE_LABELS });
  console.log(`Created issue ${data.web_url}`);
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
