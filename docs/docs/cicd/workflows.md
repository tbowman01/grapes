---
sidebar_position: 1
---

# CI/CD Workflows

GRAPES Hub automates builds, evaluations, security scanning, documentation and repository upkeep. On GitHub this is done by the workflows in `.github/workflows/`. GitLab runs equivalent jobs from `.gitlab-ci.yml` and `.gitlab/ci/*.yml`, and [Platforms](../platforms) maps each workflow to its GitLab job.

Shared logic lives in `scripts/`, not in the CI YAML, so both platforms behave the same way ([ADR-0003](../adr)).

## Overview

| Workflow | File | Runs on |
|----------|------|---------|
| Build and Publish Container Image | `build-image.yml` | Push to `main`, PRs to `main` that touch `containers/**`, `package.json` or the workflow, manual |
| Tests | `tests.yml` | Push to `main`, PRs that touch `requirements.txt`, `src/`, `tests/`, `scripts/` or the workflow, manual. Python 3.11 and 3.14 unit tests, plus Node unit tests and script syntax checks; GitLab runs the same in `python-tests` / `node-tests` |
| AI Model Evaluation | `evaluate.yml` | PRs that touch `eval/**` or the workflow, nightly at 02:00 UTC, manual |
| Security Scanning | `security-scan.yml` | Push to `main` and PRs that touch `containers/**`, `requirements.txt` or `package.json`, weekly Monday 06:00 UTC, manual |
| Deploy Documentation | `docs-deploy.yml` | Push to `main` that touches `docs/**` or the workflow (build and deploy); PRs that touch them (build only); manual |
| Update ADR Index | `adr-index.yml` | Push to `main` that touches `.adr/**` or `scripts/adr-index.mjs`, manual |
| Release | `release.yml` | `v*.*.*` tags, manual with a version |
| Housekeeping | `housekeeping.yml` | Daily at 00:00 UTC, manual |
| Developer Onboarding | `onboarding.yml` | New issues and new pull requests |
| Mirror to GitLab | `mirror-to-gitlab.yml` | Push to `main`, `v*` tags, manual (only when configured) |
| Workflow Failure Alert | `workflow-failure-alert.yml` | Completion of the build, evaluation, security, docs and mirror workflows |

## Build and Publish Container Image

Builds the `automation-runner` image from `containers/automation-runner/Dockerfile` and publishes it to GHCR as `ghcr.io/<owner>/<repo>/automation-runner`.

- **Every run** first builds the image locally and runs `scripts/smoke-test-image.sh`. The script checks that the container starts, reports its Node and Promptfoo versions, and completes an offline evaluation as both the default user and a host UID. A failing image is never pushed. GitLab's `build-image` job runs the same script.
- **Pull requests** build and smoke-test the image but don't push it.
- **Pushes to `main`** push the image tagged `main`, `main-<short-sha>` and `latest`, then generate an SBOM and run a Trivy scan (see [Security](security)).
- **Version tags** don't rebuild: `release.yml` promotes the `main-<sha>` image for the tagged commit (see [Release](#release)).

Other workflows, including the evaluation, pull `:latest`, so a repository needs one successful build on `main` before they can run.

## AI Model Evaluation

1. `validate-env` runs `scripts/ci-validate-env.sh`.
2. `evaluate` installs dependencies, pulls the `automation-runner` image and runs `npx promptfoo eval` in `eval/`. It does this once per provider in the matrix (currently only `ollama`; see [Providers](../evaluation/providers#providers-in-ci)).

   First, `scripts/eval-select-config.mjs` checks for an Ollama server at the `OLLAMA_BASE_URL` repository variable (default `http://localhost:11434`). If one answers, the job runs the full evaluation (`promptfoo.yaml`). If not, which is the case on GitHub-hosted runners unless you provide a server, it runs the no-model smoke test (`examples/smoke.yaml`) instead, so the job takes seconds rather than about 20 minutes of failed requests. The job summary and PR comment say which config ran.
3. Results are uploaded as the `eval-results-<provider>` artifact, kept for 30 days. On pull requests, the job also writes a step summary and comments on the PR.

The Promptfoo step uses `continue-on-error`, so failing test cases don't fail the workflow. Review the artifact, or gate on [baseline comparison](../evaluation/reports#baseline-comparison).

## Security Scanning

Runs Trivy against the published image, generates SBOMs, reviews dependency changes on PRs and scans the git history for secrets. See [Security](security) for details.

## Deploy Documentation

Builds this Docusaurus site from `docs/` and deploys it to GitHub Pages using `actions/upload-pages-artifact` and `actions/deploy-pages`. On GitLab, the `pages` job publishes the same build to GitLab Pages.

Only `main` is deployed. Pull requests that change the docs run the build without deploying (GitLab's `docs-build` job does the same on merge requests), so a broken page fails the PR instead of the deploy. A manual run on any other branch also stops after the build.

The build fails if a sidebar entry or internal link points to a page that doesn't exist (`onBrokenLinks: 'throw'`). Pages are parsed as MDX, so a bare `<` or `{` in prose (for example `<5 minutes`) also fails the build; write it in words or put it in backticks. To check locally before pushing:

```bash
cd docs && npm ci && npm run build
```

## Update ADR Index

Runs `node scripts/adr-index.mjs` to regenerate the [ADR index](../adr) and `.adr/README.md`, then commits the result to `main` with `[skip ci]`. Add an ADR by creating a file in `.adr/`; you don't need to edit the index by hand.

## Release

Triggered by pushing a `v*.*.*` tag, or run manually with a version:

1. `validate` checks the version format.
2. `build` **promotes** the image `main` already built and tested for the tagged commit: it re-tags `main-<short-sha>` as `1.2.3`, `1.2`, `1` and `latest`, so the released image is identical to the tested one (same digest). If `main`'s build is still running it waits for up to 30 minutes, and it fails if the commit has no `main` image (for example, a tag on a commit that isn't on `main`). It then generates an SBOM and packages a release archive.

   GitLab does the same: tag pipelines run `promote-image` (`.gitlab/ci/build.yml`), which re-tags the default branch's `sha-<short-sha>` image instead of rebuilding.
3. `create-release` generates a changelog and creates the GitHub release with the artifacts attached.

## Housekeeping

A daily maintenance workflow:

- **Stale issues and PRs:** marked stale after 30 days of inactivity and closed 7 days later.
- **Label sync:** applies `.github/labels.yml` to the repository.
- **Artifact cleanup:** removes workflow artifacts older than 90 days.
- **Dependency check:** reports outdated npm dependencies.
- **Repository metrics:** writes a metrics summary.

## Developer Onboarding

On new issues and pull requests, posts a welcome message for first-time contributors, assigns reviewers and adds labels. Pull requests are handled with `pull_request_target`, so these jobs can write to PRs from forks. They only ever check out the base branch (the default for `pull_request_target`), never the PR's code. Keep it that way if you edit them.

## Mirror to GitLab

Pushes `main` and all tags to a GitLab copy of the repository, so GitLab runs its own pipeline on every change while GitHub stays the primary. It never force-pushes: if GitLab's `main` has diverged, the job fails instead. It only runs when the `GITLAB_MIRROR_REPO` variable and `GITLAB_MIRROR_TOKEN` secret are set, and skips with a warning otherwise. See [Mirroring GitHub to GitLab](../platforms#mirroring-github-to-gitlab).

## Workflow Failure Alert

When one of the build, evaluation, security, docs or mirror workflows fails on `main`, opens an issue labelled `workflow-failure` that links to the failed run. If an open issue already exists for the same workflow and commit, it doesn't open a duplicate.

## Secrets and permissions

| Secret | Used by |
|--------|---------|
| `GITHUB_TOKEN` (automatic) | GHCR login, Pages, PR comments, issues, labels |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` | AI Model Evaluation, only when a hosted provider is enabled |
| Variable `OLLAMA_BASE_URL` | AI Model Evaluation, optional: an Ollama server the runner can reach, to run the full evaluation instead of the smoke test |
| `GITLAB_MIRROR_TOKEN` (+ variable `GITLAB_MIRROR_REPO`) | Mirror to GitLab, optional |

Each workflow declares the minimum `permissions:` it needs. For the GitLab tokens (`GITLAB_API_TOKEN`, `GITLAB_PUSH_TOKEN`, `RENOVATE_TOKEN`) and pipeline schedules, see [Platforms](../platforms).
