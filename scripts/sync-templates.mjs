#!/usr/bin/env node
/**
 * Generate the GitLab issue / merge request templates from the GitHub ones so
 * the two platforms never drift. .github/ is the source of truth.
 *
 *   .github/ISSUE_TEMPLATE/*.md          -> .gitlab/issue_templates/*.md
 *   .github/PULL_REQUEST_TEMPLATE.md     -> .gitlab/merge_request_templates/Default.md
 *
 * Usage:
 *   node scripts/sync-templates.mjs           write the generated files
 *   node scripts/sync-templates.mjs --check   exit 1 if they are out of date
 *
 * Translation rules
 *   - GitHub YAML front matter is removed. Its `labels:` become a GitLab
 *     `/label` quick action. The `title:` prefix is dropped on purpose: a
 *     `/title` quick action would overwrite a title the user already typed.
 *   - Pull request wording becomes merge request wording, and `Fixes #n`
 *     becomes `Closes #n` (GitLab's closing keyword).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const HEADER = '<!-- GENERATED from {src} by scripts/sync-templates.mjs. Do not edit; edit the source and re-run. -->\n';

/** Split GitHub front matter from the body. */
export function splitFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return { meta, body: text.slice(m[0].length) };
}

export function toMergeRequestWording(text) {
  return text
    .replace(/\bPull Requests\b/g, 'Merge Requests')
    .replace(/\bpull requests\b/g, 'merge requests')
    .replace(/\bPull Request\b/g, 'Merge Request')
    .replace(/\bpull request\b/g, 'merge request')
    .replace(/\bPRs\b/g, 'MRs')
    .replace(/\bPR\b/g, 'MR')
    .replace(/^Fixes #/gm, 'Closes #');
}

export function issueTemplate(src, text) {
  const { meta, body } = splitFrontMatter(text);
  const actions = [];
  if (meta.labels) {
    const labels = meta.labels.split(',').map((l) => l.trim()).filter(Boolean);
    if (labels.length) actions.push(`/label ${labels.map((l) => `~"${l}"`).join(' ')}`);
  }
  const tail = actions.length ? `\n\n${actions.join('\n')}\n` : '\n';
  return HEADER.replace('{src}', src) + '\n' + body.replace(/\s+$/, '') + tail;
}

export function mergeRequestTemplate(src, text) {
  return HEADER.replace('{src}', src) + '\n' + toMergeRequestWording(text).replace(/\s+$/, '') + '\n';
}

function build() {
  const out = new Map();
  const issueDir = join(root, '.github/ISSUE_TEMPLATE');
  if (existsSync(issueDir)) {
    for (const f of readdirSync(issueDir).filter((n) => n.endsWith('.md')).sort()) {
      const src = `.github/ISSUE_TEMPLATE/${f}`;
      out.set(`.gitlab/issue_templates/${f}`, issueTemplate(src, readFileSync(join(root, src), 'utf8')));
    }
  }
  const prSrc = '.github/PULL_REQUEST_TEMPLATE.md';
  if (existsSync(join(root, prSrc))) {
    out.set('.gitlab/merge_request_templates/Default.md', mergeRequestTemplate(prSrc, readFileSync(join(root, prSrc), 'utf8')));
  }
  return out;
}

function main() {
  const files = build();
  const stale = [];
  for (const [rel, content] of files) {
    const abs = join(root, rel);
    const current = existsSync(abs) ? readFileSync(abs, 'utf8') : null;
    if (current === content) continue;
    if (check) {
      stale.push(rel);
    } else {
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, content);
      console.log(`wrote ${rel}`);
    }
  }
  if (check) {
    if (stale.length) {
      console.error(`Out of date (run: node scripts/sync-templates.mjs):\n  ${stale.join('\n  ')}`);
      process.exit(1);
    }
    console.log(`GitLab templates are in sync (${files.size} files).`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
