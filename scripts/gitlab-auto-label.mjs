#!/usr/bin/env node
/**
 * Auto-label the current GitLab merge request based on the files it changes.
 * Counterpart of the "Auto-label PRs" job in .github/workflows/onboarding.yml;
 * keep the two rule sets in sync.
 *
 * Usage: node scripts/gitlab-auto-label.mjs
 *
 * Environment:
 *   GITLAB_API_TOKEN       Token with `api` scope (CI_JOB_TOKEN cannot edit MRs).
 *   CI_API_V4_URL, CI_PROJECT_ID, CI_MERGE_REQUEST_IID   provided by GitLab CI.
 *
 * Exit codes: 0 done, 3 skipped (no token / not an MR pipeline), 1 error.
 */

/** @param {string} file @returns {string[]} labels implied by a changed path */
export function labelsFor(file) {
  const labels = [];
  if (file.startsWith('docs/')) labels.push('documentation');
  if (file.startsWith('.github/workflows/') || file.startsWith('.gitlab/') || file === '.gitlab-ci.yml') {
    labels.push('area: ci/cd');
  }
  if (file.startsWith('eval/')) labels.push('area: evaluation');
  if (file.startsWith('containers/')) labels.push('area: docker');
  if (file.includes('security') || file.includes('trivy')) labels.push('area: security');
  if (file.endsWith('.md')) labels.push('documentation');
  if (file.includes('test')) labels.push('test');
  return labels;
}

async function main() {
  const { GITLAB_API_TOKEN, CI_API_V4_URL, CI_PROJECT_ID, CI_MERGE_REQUEST_IID } = process.env;
  if (!CI_MERGE_REQUEST_IID || !CI_API_V4_URL || !CI_PROJECT_ID) {
    console.log('Not a merge request pipeline; skipping.');
    return 3;
  }
  if (!GITLAB_API_TOKEN) {
    console.log('GITLAB_API_TOKEN is not set; skipping auto-label (see docs/docs/platforms.md).');
    return 3;
  }

  const base = `${CI_API_V4_URL}/projects/${encodeURIComponent(CI_PROJECT_ID)}/merge_requests/${CI_MERGE_REQUEST_IID}`;
  const headers = { 'PRIVATE-TOKEN': GITLAB_API_TOKEN, 'Content-Type': 'application/json' };

  const files = [];
  for (let page = 1; page <= 30; page++) {
    const res = await fetch(`${base}/diffs?per_page=100&page=${page}`, { headers });
    if (!res.ok) throw new Error(`GET diffs -> ${res.status} ${await res.text()}`);
    const diffs = await res.json();
    for (const d of diffs) files.push(d.new_path, d.old_path);
    if (diffs.length < 100) break;
  }

  const labels = new Set(files.filter(Boolean).flatMap(labelsFor));
  if (labels.size === 0) {
    console.log('No matching labels.');
    return 0;
  }
  const add = [...labels].join(',');
  const res = await fetch(base, { method: 'PUT', headers, body: JSON.stringify({ add_labels: add }) });
  if (!res.ok) throw new Error(`PUT merge request -> ${res.status} ${await res.text()}`);
  console.log(`Added labels: ${add}`);
  return 0;
}

// Run only when executed directly, so labelsFor() stays importable for tests.
if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      console.error(String(err.message ?? err));
      process.exit(1);
    },
  );
}
