# Changelog

All notable changes to GRAPES Hub will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Guides with worked examples: a no-model smoke test, a baseline regression
  gate, and a two-model security review comparison (`docs/docs/guides/`)
- `eval/examples/smoke.yaml` (Promptfoo `echo` provider, no model or API key)
  and `eval/examples/compare-models.yaml`
- `EVAL_CONFIG` and `BASELINE` variables for `make eval`, `make eval-local`
  and `make baseline-compare`
- Unit tests for the results loader; `make test` / `npm test` now run them
- CI evaluation (GitHub and GitLab) runs the full config only when an Ollama
  server answers at `OLLAMA_BASE_URL`; otherwise it runs the smoke test in
  seconds instead of erroring on all 40 cases for ~20 minutes
  (`scripts/eval-select-config.mjs`)

### Fixed
- `eval/promptfoo.yaml` used keys Promptfoo doesn't recognize (`datasets:`,
  prompt `content:`, `testConfig:`, provider IDs in `config.model`), so no
  datasets were evaluated. It now loads all 40 cases through `tests:`
- Dataset lines are now Promptfoo test cases (`vars`, `assert`, `prompts`):
  each case checks that the answer names the expected issue and runs only
  against its own prompt. A malformed line in `code-review-samples.jsonl` is
  repaired
- `make report`, `make baseline-compare` and `make cost-report` read real
  Promptfoo results (via `scripts/lib/eval-results.mjs`) as well as the
  baseline format; the report escapes test names, and the cost report skips
  non-result files and splits cost by each row's provider
- `make eval` passes `OLLAMA_BASE_URL`, `OPENAI_API_KEY` and
  `ANTHROPIC_API_KEY` into the container when they are set
- `npm test` was a placeholder that always failed
- Docs described the old config format and `.env` settings Promptfoo never reads

### Changed
- Default per-test latency limit raised from 5 s to 30 s, so local models on a
  CPU don't fail on response time alone

## [1.1.0] - 2026-12-02

First tagged release since 1.0.0: GitHub + GitLab support, a working
distroless runner image, Anchore supply-chain checks, a live docs site, and
current dependencies across the board.

### Upgrade notes
- **Python 3.11+** is now required (3.10 reached end of life in October 2026;
  flake8 7.5 needs 3.11).
- **Node.js 26** (current LTS) replaces Node 22 in the image, CI and `engines`.
- The runner image no longer has a shell: run it as
  `docker run <image> promptfoo eval -c promptfoo.yaml` (or `node ...`).
  `npx promptfoo ...` invocations still work through a compatibility shim.

### Added - Supply chain and security
- Grype vulnerability scanning and Grant license policy (`.grant.yaml`) on the
  Syft SBOM, on GitHub and GitLab, via `scripts/anchore-scan.sh` (pinned,
  SHA-256-verified tools). Grype fails on critical vulnerabilities with a fix;
  Grant fails on licenses outside the allow-list
- GitLab SAST template alongside Secret Detection
- `SECURITY.md` security policy with private vulnerability reporting
- Every GitHub Action pinned to a commit SHA; Dependabot groups Actions, pip and
  Docker base-image updates and now also tracks the bundled Promptfoo

### Added - Platform and CI
- GitHub to GitLab mirror (`mirror-to-gitlab.yml`): pushes `main` and tags, never
  force-pushes
- Container smoke test (`scripts/smoke-test-image.sh`) before every image push on
  both platforms: starts the image and runs an offline evaluation
- `tests.yml` and GitLab `python-tests` / `node-tests`: Python 3.11 + 3.14 and
  Node unit tests on every pull request
- Docs build on pull requests (deploy only from `main`); GitHub Pages enabled

### Added - GitLab support
- GitLab CI/CD pipeline (`.gitlab-ci.yml`, `.gitlab/ci/*.yml`) mirroring the GitHub
  workflows: image build to the GitLab Container Registry, evaluation, Trivy
  scanning and SBOMs, GitLab Secret Detection, GitLab Pages docs, releases via the
  Generic Package Registry, ADR index, and scheduled housekeeping
- `renovate.json` and a scheduled Renovate job for dependency updates on GitLab
- `.triage-policies.yml` (gitlab-triage) for stale issue/MR handling
- GitLab issue and merge request templates, generated from the `.github/` sources by
  `scripts/sync-templates.mjs`
- `scripts/lib/git-provider.sh` for provider detection (GitHub/GitLab, self-hosted)
- `scripts/gitlab-mr-comment.mjs`, `gitlab-auto-label.mjs`, `sync-labels.mjs`,
  `release-notes.sh`, `npm-install.sh`
- `docs/repo-info.cjs` for provider-neutral docs links
- GitLab `pipeline-failure-alert` job (issue on default branch, MR comment) and
  `welcome-mr` / `welcome-issues` jobs for first-time contributors, backed by
  `scripts/gitlab-failure-alert.mjs`, `gitlab-welcome.mjs` and `lib/gitlab-api.mjs`
- `make provider` and `make login` targets
- Platform guide (`docs/docs/platforms.md`) and ADR 0003

### Changed
- Node.js 22 -> 26 LTS; image now `node:26-trixie` / `distroless/nodejs26-debian13`
- Minimum Python 3.10 -> 3.11; dev dependencies updated (pytest 9, flake8 7.5,
  black 26, mypy 2, pytest-asyncio 1.5); unused `pylint` removed (GPL-2.0-or-later)
- All GitHub Actions moved to their Node 24 releases (CodeQL upload-sarif v4)
- Label sync on GitHub uses `scripts/sync-labels.mjs` (shared with GitLab)
  instead of `EndBug/label-sync`; Dependabot's ecosystem labels added
- Roadmap refreshed for 2027 (`docs/vision/roadmap.md`)
- Project name expansion is now "Git Remote AI Powered Evaluation Solution"
- `CODEOWNERS` moved to the repository root so GitHub and GitLab both read it
- `scripts/wiki-sync.sh` works on GitHub and GitLab wikis, pushes the wiki's actual
  default branch instead of a hardcoded `master`, and cleans up its temp directory
- Docs site links and edit URLs resolve from the detected provider
- pre-commit validates GitHub workflows, GitLab CI and Renovate config

### Fixed
- The runner image could not start (bash entrypoint on a shell-less distroless
  base) and did not contain Promptfoo; replaced by `entrypoint.mjs` with a
  pinned, bundled Promptfoo
- Critical `cross-spawn` (CVE-2026-137199) and high `ws` vulnerabilities in the
  image's Promptfoo dependencies, via npm `overrides`
- Docs site never built (missing sidebar pages, invalid MDX, out-of-site ADR
  links); five documentation pages added
- CI: unresolvable Trivy action pin, invalid image tags on PRs, missing SARIF
  upload permission, SBOM scan input, CycloneDX 1.7 vs Trivy, failure alert
  crashing on PR comments, ADR index showing every status as "Unknown"
- GitHub workflows: stop interpolating `workflow_dispatch` input (`release.yml`) and
  `workflow_run` fields such as branch names (`workflow-failure-alert.yml`) directly
  into shell/JS; pin `trufflesecurity/trufflehog` to v3.100.1 instead of `@main`
- `adr-index.yml` now detects new (untracked) index files, which `git diff` ignored
- `docs-deploy.yml` and `evaluate.yml` no longer fail on `npm ci` when no lockfile is
  committed (falls back to `npm install` via `scripts/npm-install.sh`)
- Committed the generated ADR index (`docs/docs/adr.md`, `.adr/README.md`) that the
  docs sidebar references; it was previously never committed

## [1.0.0] - 2025-11-12

### Added - Year 1 Complete

#### Q1: Infrastructure Bootstrap
- Repository scaffolding with complete directory structure
- Multi-stage Dockerfile with distroless runtime
- Core Makefile with 15+ targets
- GitHub Container Registry integration
- Basic CI/CD pipeline
- Environment configuration system

#### Q2: Evaluation Pipeline MVP
- Promptfoo integration with 3 providers (Ollama, OpenAI, Anthropic)
- 40 evaluation test cases across 4 categories
- Security scanning workflow (Trivy, SBOM, secrets)
- Baseline comparison system
- HTML report generation
- Cost tracking and analysis
- 2 new datasets (security, performance reviews)

#### Q3: Documentation & Observability
- Complete Docusaurus documentation site
- GitHub Pages deployment workflow
- ADR auto-indexing system
- Workflow failure monitoring
- 8 comprehensive documentation pages
- Custom branding and theme

#### Q4: Security & Developer Experience
- Dependabot configuration for automated updates
- Pre-commit hooks for code quality
- OIDC authentication for workflows
- Wiki synchronization script
- Developer onboarding automation
- Release workflow with artifact generation

### Workflows
- `build-image.yml` - Build and publish container images
- `evaluate.yml` - Run AI model evaluations
- `security-scan.yml` - Comprehensive security scanning
- `docs-deploy.yml` - Deploy documentation to GitHub Pages
- `adr-index.yml` - Auto-generate ADR index
- `workflow-failure-alert.yml` - Monitor and alert on failures
- `housekeeping.yml` - Repository maintenance automation
- `onboarding.yml` - Welcome and guide new contributors
- `release.yml` - Automated release management

### Scripts
- `adr-index.mjs` - ADR indexing automation
- `baseline-compare.mjs` - Regression detection
- `cost-tracker.mjs` - Cost monitoring
- `generate-report.mjs` - HTML report generation
- `ci-validate-env.sh` - Environment validation
- `docs-build.mjs` - Documentation build
- `wiki-sync.sh` - Wiki synchronization

### Documentation
- Complete installation guide
- Quick start tutorial (5 minutes)
- Configuration reference
- Evaluation system overview
- 3-year roadmap
- Contributing guidelines
- Architecture decision records

### Security
- Trivy vulnerability scanning
- SBOM generation (CycloneDX & SPDX)
- Secrets detection with TruffleHog
- Dependency review automation
- Pre-commit hooks for secret prevention
- OIDC authentication support

## [Unreleased]

### Planned for Year 2 (2027)
- Evaluation foundations: all 4 datasets, working provider selection, model choice in one
  place, baseline comparison on latency and cost in CI, a working `make test`
- AI-powered PR/MR code review on GitHub and GitLab
- Multi-model orchestration
- Trend reports, webhook notifications and multi-arch images

See `docs/vision/roadmap.md` for details.

## Release Notes

### v1.0.0 Highlights

GRAPES Hub v1.0.0 represents the completion of Year 1 development, delivering a production-ready AI-powered GitHub automation framework with:

- **Complete Infrastructure** - Containerized, secure, and scalable
- **40 Test Cases** - Comprehensive evaluation coverage
- **Enterprise Security** - SBOM, Trivy, secrets detection
- **Professional Documentation** - Docusaurus site with GitHub Pages
- **Automated Operations** - 9 GitHub Actions workflows
- **Developer Experience** - Pre-commit hooks, onboarding, release automation

### Breaking Changes

None - this is the initial stable release.

### Migration Guide

This is the first stable release. For new installations, see the [Installation Guide](https://tbowman01.github.io/grapes/docs/getting-started/installation).

### Known Issues

None at this time.

### Contributors

- @tbowman01 - Initial development and architecture

---

**Full Changelog**: https://github.com/tbowman01/grapes/commits/v1.0.0
