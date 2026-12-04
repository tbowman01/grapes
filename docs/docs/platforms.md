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
| SBOM | Syft (CycloneDX + SPDX) | Trivy (CycloneDX + SPDX), Syft (`anchore-scan` job) |
| SBOM vulnerability scan | Grype → Security tab (SARIF) | Grype (`anchore-scan` job), JSON + SARIF artifacts |
| License policy (`.grant.yaml`) | Grant | Grant (`anchore-scan` job) |
| Dependency / license review | `dependency-review-action` | Trivy `fs` on merge requests |
| Secret scanning | TruffleHog | GitLab Secret Detection template |
| Static analysis (SAST) | none | GitLab SAST template |
| Docs site | GitHub Pages | GitLab Pages (`pages` job) |
| Releases | `release.yml` | `.gitlab/ci/release.yml` (Release + Generic Package Registry) |
| ADR index | `adr-index.yml` | `adr-index` job |
| Stale issues / PRs | `actions/stale` | `gitlab-triage` + `.triage-policies.yml` |
| Label sync | `scripts/sync-labels.mjs` (housekeeping) | `scripts/sync-labels.mjs` |
| Auto-label PRs/MRs | `onboarding.yml` | `scripts/gitlab-auto-label.mjs` |
| First-time contributor welcome | `onboarding.yml` | `scripts/gitlab-welcome.mjs` |
| Pipeline failure alerts | `workflow-failure-alert.yml` | `pipeline-failure-alert` job (`.post` stage) |
| Dependency updates | Dependabot (or Renovate) | Renovate |
| Code owners | `CODEOWNERS` (repo root, shared) | `CODEOWNERS` (repo root, shared) |
| Issue / PR templates | `.github/` (source) | `.gitlab/` (generated) |
| Repository mirroring | `mirror-to-gitlab.yml` pushes `main` + tags | receives the mirror (see [below](#mirroring-github-to-gitlab)) |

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

There are two ways to run on GitLab:

- **Standalone:** GitLab is the only home, or you develop on both independently. Push the repository yourself:

  ```bash
  git remote add gitlab git@gitlab.com:<namespace>/<project>.git
  git push gitlab --all && git push gitlab --tags
  ```

- **Mirror of GitHub:** GitHub stays the primary and GitLab runs its own pipelines on a copy. Follow [Mirroring GitHub to GitLab](#mirroring-github-to-gitlab) instead of pushing by hand.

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
| `OLLAMA_BASE_URL` | URL of an Ollama server the runner can reach (optional; without one, `evaluate` runs the smoke test) | `evaluate` |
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

## Mirroring GitHub to GitLab

Use this when GitHub is the primary repository and GitLab should run its own pipelines on an up-to-date copy.

GitLab's built-in **pull** mirroring, and "Run CI/CD for external repository" which is built on it, require **GitLab Premium** or above. GitLab's **push** mirrors go the other way, from GitLab to the target, so don't point one at the GitHub primary: it can overwrite or delete GitHub branches. On the Free tier, GitHub pushes to GitLab instead, using `.github/workflows/mirror-to-gitlab.yml`.

### Setup

1. **Create an empty GitLab project.** Choose **New project → Create blank project**, and **uncheck** "Initialize repository with a README", "Enable Static Application Security Testing (SAST)" and "Enable Secret Detection". Each of those creates a commit on GitLab's `main`, which makes it diverge from GitHub and causes the first mirror push to be rejected. Both scanners are already configured in `.gitlab/ci/security.yml`.
2. **Create a GitLab project access token** (**Settings → Access tokens**) with the **Maintainer** role and the **`write_repository`** scope. Maintainer is required to push to the protected `main`.
3. **Configure GitHub** (**Settings → Secrets and variables → Actions**):
   - Secret **`GITLAB_MIRROR_TOKEN`**: the token from step 2.
   - Variable **`GITLAB_MIRROR_REPO`**: the project path without a scheme, for example `gitlab.com/acme/grapes`.
4. **Run the workflow** once from **Actions → Mirror to GitLab → Run workflow**. After that it runs on every push to `main` and every `v*` tag.

Without the variable or the secret, the workflow skips with a warning, so forks and copies of this template don't push anywhere.

### How it behaves

- It pushes `main` and all tags. Other branches stay on GitHub, and reviews happen in GitHub pull requests.
- It never force-pushes. If GitLab's `main` has commits that aren't on GitHub, the push is rejected and the job fails, which triggers the [failure alert](cicd/workflows#workflow-failure-alert). To fix it, remove the extra commits on GitLab, or recreate the project empty, then re-run the workflow.
- Each push starts the GitLab pipeline like any other push.

### GitLab settings for a mirror

Anything that writes to GitLab's `main` breaks the mirror, so on a mirror:

| Setting | Why |
|---|---|
| Leave **`GITLAB_PUSH_TOKEN`** unset | The `adr-index` job would commit an index with GitLab links to `main`. Without the token it skips, and the index committed on GitHub is used. |
| Don't schedule **Renovate** (`SCHEDULE=renovate`) | Dependabot updates the GitHub primary; Renovate MRs on the mirror can't be merged there. |
| **Do** set **`GITLAB_API_TOKEN`** | MR comments, labels and failure alerts only write to GitLab issues and MRs, not the repository. |
| Optionally protect `main` with **Allowed to push: Maintainers** and no one else | Keeps people from committing directly to the mirror. |

Branches deleted on GitHub aren't deleted on GitLab. The mirror only pushes `main` and tags, so it creates no other branches there anyway.

## Keeping the platforms in sync

- Change **behaviour** in `scripts/`, then both pipelines pick it up.
- Change **orchestration** (triggers, stages, caching) in both
  `.github/workflows/` and `.gitlab/ci/`.
- Edit issue/PR templates only under `.github/`, then run
  `node scripts/sync-templates.mjs`. CI and pre-commit fail if the generated
  GitLab copies are stale.
- `CODEOWNERS` must exist **only** at the repository root. On GitLab the listed
  users must be project members.
