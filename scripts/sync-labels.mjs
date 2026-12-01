#!/usr/bin/env node
/**
 * Sync the repository labels defined in .github/labels.yml to GitLab or GitHub.
 * Used by the GitLab `label-sync` job and the GitHub housekeeping workflow.
 *
 * Usage: node scripts/sync-labels.mjs [labels-file] [--dry-run]
 *
 * Environment (GitLab is used when its variables are set, otherwise GitHub):
 *   GitLab: GITLAB_API_TOKEN (`api` scope, Maintainer role), plus CI_API_V4_URL
 *           and CI_PROJECT_ID (provided by GitLab CI, or set manually).
 *   GitHub: GITHUB_TOKEN (issues: write) and GITHUB_REPOSITORY (owner/repo);
 *           GITHUB_API_URL is honoured for GitHub Enterprise. All are provided
 *           in GitHub Actions except GITHUB_TOKEN, which the step passes in.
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

const env = process.env;

// Platform adapters: create a label, or update it in place if it exists.
function gitlab() {
  const base = `${env.CI_API_V4_URL}/projects/${encodeURIComponent(env.CI_PROJECT_ID)}/labels`;
  const headers = { 'PRIVATE-TOKEN': env.GITLAB_API_TOKEN, 'Content-Type': 'application/json' };
  return {
    name: 'GitLab',
    headers,
    create: (l) => ['POST', base, { name: l.name, color: `#${l.color}`, description: l.description }, 201, 409],
    update: (l) => ['PUT', `${base}/${encodeURIComponent(l.name)}`, { new_name: l.name, color: `#${l.color}`, description: l.description }, 200],
  };
}

function github() {
  const base = `${env.GITHUB_API_URL || 'https://api.github.com'}/repos/${env.GITHUB_REPOSITORY}/labels`;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
  return {
    name: 'GitHub',
    headers,
    // GitHub answers 422 "already_exists" for an existing label.
    create: (l) => ['POST', base, { name: l.name, color: l.color, description: l.description }, 201, 422],
    update: (l) => ['PATCH', `${base}/${encodeURIComponent(l.name)}`, { new_name: l.name, color: l.color, description: l.description }, 200],
  };
}

let api;
if (env.GITLAB_API_TOKEN && env.CI_API_V4_URL && env.CI_PROJECT_ID) api = gitlab();
else if (env.GITHUB_TOKEN && env.GITHUB_REPOSITORY) api = github();
else {
  console.error('Set GITLAB_API_TOKEN + CI_API_V4_URL + CI_PROJECT_ID (GitLab) or GITHUB_TOKEN + GITHUB_REPOSITORY (GitHub).');
  process.exit(1);
}

async function call(method, url, payload) {
  const res = await fetch(url, { method, headers: api.headers, body: payload ? JSON.stringify(payload) : undefined });
  return { status: res.status, text: await res.text() };
}

let created = 0;
let updated = 0;
let failed = 0;
for (const raw of labels) {
  const l = { ...raw, color: raw.color.replace(/^#/, '') };
  const [cm, cu, cp, cOk, cExists] = api.create(l);
  let r = await call(cm, cu, cp);
  if (r.status === cOk) {
    created++;
  } else if (r.status === cExists) {
    // Already exists: update colour/description in place.
    const [um, uu, up, uOk] = api.update(l);
    r = await call(um, uu, up);
    if (r.status === uOk) updated++;
    else {
      failed++;
      console.error(`update failed for "${l.name}": ${r.status} ${r.text}`);
    }
  } else {
    failed++;
    console.error(`create failed for "${l.name}": ${r.status} ${r.text}`);
  }
}
console.log(`${api.name} labels: ${created} created, ${updated} updated, ${failed} failed.`);
process.exit(failed ? 1 : 0);
