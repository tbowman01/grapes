---
sidebar_position: 5
title: GitHub & GitLab
---

# Running on GitHub and GitLab

GRAPES Hub runs on **GitHub Actions** and **GitLab CI/CD** (GitLab.com and
self-managed). The pipeline logic lives in `scripts/`; each platform has a thin
adapter that calls it. See ADR 0003 in the [ADR index](adr.md) for the reasoning.

## Feature mapping

| Capability | GitHub | GitLab |
|---|---|---|
| Build & publish image | `build-image.yml` → GHCR | `.gitlab/ci/build.yml` → Container Registry |
| AI evaluation | `evaluate.yml` | `.gitlab/ci/evaluate.yml` |
| Vulnerability scan | Trivy → Security tab (SARIF) | Trivy → `container_scanning` report + JSON artifact |
| SBOM | Syft (CycloneDX) | Trivy (CycloneDX + SPDX) |
| Dependency / license review | `dependency-review-action` | Trivy `fs` on merge requests |
| Secret scanning | TruffleHog | GitLab Secret Detection template |
| Docs site | GitHub Pages | GitLab Pages (`pages` job) |
| Releases | `release.yml` | `.gitlab/ci/release.yml` (Release + Generic Package Registry) |
| ADR index | `adr-index.yml` | `adr-index` job |
| Stale issues / PRs | `actions/stale` | `gitlab-triage` + `.triage-policies.yml` |
| Label sync | `EndBug/label-sync` | `scripts/sync-labels.mjs` |
| Auto-label PRs/MRs | `onboarding.yml` | `scripts/gitlab-auto-label.mjs` |
| First-time contributor welcome | `onboarding.yml` | `scripts/gitlab-welcome.mjs` |
| Pipeline failure alerts | `workflow-failure-alert.yml` | `pipeline-failure-alert` job (`.post` stage) |
| Dependency updates | Dependabot (or Renovate) | Renovate |
| Code owners | `CODEOWNERS` (repo root, shared) | `CODEOWNERS` (repo root, shared) |
| Issue / PR templates | `.github/` (source) | `.gitlab/` (generated) |

## Differences and gaps

These GitHub features have no direct GitLab equivalent:

- **GitHub Discussions** — the docs site links to Issues only on GitLab.
- **Security tab SARIF upload** — GitLab shows Container Scanning findings in
  the merge request and Security dashboard on **Ultimate**; on Free/Premium the
  report is a downloadable job artifact (`trivy-results.json`).
- **Event-driven bots** — `onboarding.yml` reacts to issue/PR events, and GitLab
  CI has no "issue opened" trigger. Merge requests are welcomed immediately
  because their pipeline runs on open, but **issues are welcomed by the daily
  `housekeeping` run**, so expect up to a day of lag. Merge requests from forks
  run without CI/CD variables (no token) and are not welcomed. Auto-assigned
  reviewers are not ported; use `CODEOWNERS` approval rules.
- **Pipeline failure alerts** — the `pipeline-failure-alert` job opens an issue
  (default branch only, one per commit) and comments on merge requests. It is a
  pipeline-level check rather than per-workflow, and needs `GITLAB_API_TOKEN`.
  GitLab's built-in failure notifications also work without any token.
- **Artifact cleanup** — not needed; every GitLab job sets `expire_in`.
- **TruffleHog `--only-verified`** — GitLab Secret Detection does not verify
  that a secret is live, so expect more findings.
- **Manual release dispatch** — GitLab releases are triggered by pushing a
  `vX.Y.Z` tag (`git tag v1.2.3 && git push origin v1.2.3`) rather than a form.

## Setting up GitLab

### 1. Create the project

```bash
git remote add gitlab git@gitlab.com:<namespace>/<project>.git
git push gitlab --all && git push gitlab --tags
```

Check detection with `make provider`. For a self-managed instance whose host
does not contain "gitlab", set `GIT_PROVIDER=gitlab` (see `.env.example`).

### 2. Required settings

- **Container Registry** enabled (Settings → General → Visibility).
- **Pages** enabled for the docs site. The URL is derived automatically from
  `CI_PAGES_URL`.
- **Runners** that support Docker-in-Docker (privileged). GitLab.com shared
  runners do. Self-managed runners must allow privileged containers for
  `build-image`.
- GitLab **17.0 or later** (uses `rules:interruptible`, `needs:optional` and
  prefilled variable options).

### 3. CI/CD variables (Settings → CI/CD → Variables)

All are optional; jobs that need one skip with a warning when it is missing.

| Variable | Scope needed | Used by |
|---|---|---|
| `GITLAB_API_TOKEN` | project access token, `api`, Maintainer | MR comments, auto-label, welcome, failure alerts, label sync, triage |
| `GITLAB_PUSH_TOKEN` | project access token, `write_repository` | `adr-index` committing back to the default branch |
| `RENOVATE_TOKEN` | project access token, `api` + `write_repository` | `renovate` |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` | provider keys | `evaluate` |
| `GIT_PUSH_TOKEN` | wiki write access | `scripts/wiki-sync.sh` |

Mark tokens **Masked**, and **Protected** if they should only reach protected
branches/tags. `CI_JOB_TOKEN` cannot write MR notes or edit labels, which is why
`GITLAB_API_TOKEN` is needed. If the default branch is protected, the push token's
role must be allowed to push to it.

### 4. Pipeline schedules (CI/CD → Schedules)

Create one schedule per row and set the `SCHEDULE` variable:

| `SCHEDULE` | Suggested cron | Runs |
|---|---|---|
| `nightly-eval` | `0 2 * * *` | AI evaluation |
| `weekly-security` | `0 6 * * 1` | image scan + SBOM of `:latest` |
| `housekeeping` | `0 0 * * *` | stale triage, label sync, metrics |
| `renovate` | `0 5 * * *` | dependency update MRs |

The `triage` job is a **dry run** until you set `TRIAGE_DRY_RUN=false`; review
its job log first.

### 5. Images

Set these in `.env` to match the GitLab registry (`make image`, `make push`):

```bash
IMAGE_REGISTRY=registry.gitlab.com
IMAGE_OWNER=<namespace>
IMAGE_NAME=<project>/automation-runner
```

CI itself uses `$CI_REGISTRY_IMAGE/automation-runner`; no configuration needed.

## Setting up GitHub

Unchanged from before: enable Actions, Pages, and GHCR. Dependabot is
configured in `.github/dependabot.yml`. To use Renovate on GitHub instead,
install the Renovate app and delete `dependabot.yml` so you do not get duplicate
update PRs.

## Keeping the platforms in sync

- Change **behaviour** in `scripts/`, then both pipelines pick it up.
- Change **orchestration** (triggers, stages, caching) in both
  `.github/workflows/` and `.gitlab/ci/`.
- Edit issue/PR templates only under `.github/`, then run
  `node scripts/sync-templates.mjs`. CI and pre-commit fail if the generated
  GitLab copies are stale.
- `CODEOWNERS` must exist **only** at the repository root. On GitLab the listed
  users must be project members.
