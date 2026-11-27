#!/usr/bin/env node
/**
 * Create or update a single "sticky" comment on the current GitLab merge request.
 *
 * Usage: node scripts/gitlab-mr-comment.mjs <markdown-file> [marker]
 *
 * Environment:
 *   GITLAB_API_TOKEN       Project/group access token (scope: api) or PAT. Required:
 *                          CI_JOB_TOKEN cannot write merge request notes.
 *   CI_API_V4_URL, CI_PROJECT_ID, CI_MERGE_REQUEST_IID   provided by GitLab CI.
 *
 * The comment is identified by an HTML marker so re-runs update it in place
 * instead of adding a new note on every pipeline.
 *
 * Exit codes: 0 posted, 3 skipped (no token / not an MR pipeline), 1 error.
 */
import { readFileSync } from 'node:fs';

const [file, marker = '<!-- grapes-hub:eval-summary -->'] = process.argv.slice(2);
if (!file) {
  console.error('usage: gitlab-mr-comment.mjs <markdown-file> [marker]');
  process.exit(1);
}

const { GITLAB_API_TOKEN, CI_API_V4_URL, CI_PROJECT_ID, CI_MERGE_REQUEST_IID } = process.env;

if (!CI_MERGE_REQUEST_IID || !CI_API_V4_URL || !CI_PROJECT_ID) {
  console.log('Not a merge request pipeline; skipping comment.');
  process.exit(3);
}
if (!GITLAB_API_TOKEN) {
  console.log('GITLAB_API_TOKEN is not set; skipping MR comment (see docs/docs/platforms.md).');
  process.exit(3);
}

const base = `${CI_API_V4_URL}/projects/${encodeURIComponent(CI_PROJECT_ID)}/merge_requests/${CI_MERGE_REQUEST_IID}/notes`;
const headers = { 'PRIVATE-TOKEN': GITLAB_API_TOKEN, 'Content-Type': 'application/json' };
const body = `${marker}\n${readFileSync(file, 'utf8')}`;

async function api(url, init = {}) {
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    throw new Error(`${init.method ?? 'GET'} ${url} -> ${res.status} ${await res.text()}`);
  }
  return res.json();
}

async function findExisting() {
  for (let page = 1; page <= 20; page++) {
    const notes = await api(`${base}?per_page=100&page=${page}`);
    const hit = notes.find((n) => !n.system && typeof n.body === 'string' && n.body.startsWith(marker));
    if (hit) return hit;
    if (notes.length < 100) return null;
  }
  return null;
}

try {
  const existing = await findExisting();
  if (existing) {
    await api(`${base}/${existing.id}`, { method: 'PUT', body: JSON.stringify({ body }) });
    console.log(`Updated MR note ${existing.id}`);
  } else {
    const created = await api(base, { method: 'POST', body: JSON.stringify({ body }) });
    console.log(`Created MR note ${created.id}`);
  }
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
