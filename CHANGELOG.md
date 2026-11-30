# Changelog

All notable changes to GRAPES Hub will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
- Project name expansion is now "Git Remote AI Powered Evaluation Solution"
- `CODEOWNERS` moved to the repository root so GitHub and GitLab both read it
- `scripts/wiki-sync.sh` works on GitHub and GitLab wikis, pushes the wiki's actual
  default branch instead of a hardcoded `master`, and cleans up its temp directory
- Docs site links and edit URLs resolve from the detected provider
- pre-commit validates GitHub workflows, GitLab CI and Renovate config

### Fixed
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
