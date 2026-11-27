#!/usr/bin/env node
/**
 * Sync the repository labels defined in .github/labels.yml to a GitLab project.
 * (GitHub is synced by the EndBug/label-sync action in housekeeping.yml.)
 *
 * Usage: node scripts/sync-labels.mjs [labels-file] [--dry-run]
 *
 * Environment:
 *   GITLAB_API_TOKEN   Token with `api` scope (Maintainer role to manage labels).
 *   CI_API_V4_URL, CI_PROJECT_ID   provided by GitLab CI (or set manually).
 *
 * Labels are created or updated; labels not in the file are left alone
 * (equivalent to delete-other-labels: false).
 *
 * The labels file is a flat list of `name` / `color` / `description` entries.
 * It is parsed with a small purpose-built reader so the script needs no
 * dependencies; it supports only that shape.
 */
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const file = args.find((a) => !a.startsWith('--')) ?? '.github/labels.yml';

export function parseLabels(text) {
  const labels = [];
  let current = null;
  const unquote = (v) => v.trim().replace(/^(['"])(.*)\1$/, '$2');
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+#.*$/, '').trimEnd();
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    let m = line.match(/^-\s+name:\s*(.+)$/);
    if (m) {
      current = { name: unquote(m[1]), color: '', description: '' };
      labels.push(current);
      continue;
    }
    m = line.match(/^\s+(color|description):\s*(.*)$/);
    if (m && current) current[m[1]] = unquote(m[2]);
  }
  return labels;
}

const labels = parseLabels(readFileSync(file, 'utf8'));
if (labels.length === 0) {
  console.error(`No labels parsed from ${file}`);
  process.exit(1);
}
if (dryRun) {
  for (const l of labels) console.log(`${l.name}  #${l.color}  ${l.description}`);
  console.log(`\n${labels.length} labels parsed (dry run, nothing sent).`);
  process.exit(0);
}

const { GITLAB_API_TOKEN, CI_API_V4_URL, CI_PROJECT_ID } = process.env;
if (!GITLAB_API_TOKEN || !CI_API_V4_URL || !CI_PROJECT_ID) {
  console.error('GITLAB_API_TOKEN, CI_API_V4_URL and CI_PROJECT_ID are required.');
  process.exit(1);
}

const base = `${CI_API_V4_URL}/projects/${encodeURIComponent(CI_PROJECT_ID)}/labels`;
const headers = { 'PRIVATE-TOKEN': GITLAB_API_TOKEN, 'Content-Type': 'application/json' };

async function call(method, url, payload) {
  const res = await fetch(url, { method, headers, body: payload ? JSON.stringify(payload) : undefined });
  return { status: res.status, text: await res.text() };
}

let created = 0;
let updated = 0;
let failed = 0;
for (const l of labels) {
  const payload = { name: l.name, color: `#${l.color.replace(/^#/, '')}`, description: l.description };
  let r = await call('POST', base, payload);
  if (r.status === 201) {
    created++;
  } else if (r.status === 409) {
    // Already exists: update colour/description in place.
    r = await call('PUT', `${base}/${encodeURIComponent(l.name)}`, {
      new_name: l.name,
      color: payload.color,
      description: payload.description,
    });
    if (r.status === 200) updated++;
    else {
      failed++;
      console.error(`update failed for "${l.name}": ${r.status} ${r.text}`);
    }
  } else {
    failed++;
    console.error(`create failed for "${l.name}": ${r.status} ${r.text}`);
  }
}
console.log(`Labels: ${created} created, ${updated} updated, ${failed} failed.`);
process.exit(failed ? 1 : 0);
