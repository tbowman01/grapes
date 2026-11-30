# 3. Support Both GitHub and GitLab

Date: 2026-11-27

## Status

Accepted

## Context

GRAPES Hub was built as a GitHub-only template: GitHub Actions workflows,
GHCR, GitHub Pages, Dependabot, and several scripts with hardcoded
`github.com` URLs. Teams that host on GitLab (including self-managed
instances) cannot adopt it without rewriting the automation, and the two
copies would then drift apart.

## Decision

The repository is **platform-neutral at its core, with a thin adapter per
platform**:

1. **Shared logic lives in `scripts/`**, not in CI YAML. Both
   `.github/workflows/` and `.gitlab-ci.yml` call the same scripts
   (`ci-validate-env.sh`, `adr-index.mjs`, `wiki-sync.sh`, ...).
2. **`scripts/lib/git-provider.sh` detects the provider** (CI environment,
   then the `origin` remote) and exports `GIT_PROVIDER`, `REPO_URL`,
   `ISSUES_URL`, etc. `GIT_PROVIDER`/`GIT_HOST`/`REPO_SLUG` override it for
   self-hosted instances with unconventional hostnames. The docs site uses
   the equivalent `docs/repo-info.cjs`.
3. **GitLab CI mirrors the GitHub workflows 1:1** in `.gitlab-ci.yml` and
   `.gitlab/ci/*.yml` (see the mapping table in `docs/docs/platforms.md`).
4. **Single sources of truth for non-CI config**:
   - `CODEOWNERS` at the repo root (read by both platforms).
   - `.github/ISSUE_TEMPLATE` and `.github/PULL_REQUEST_TEMPLATE.md` generate
     the `.gitlab/` templates via `scripts/sync-templates.mjs`; CI fails if
     they drift.
   - `.github/labels.yml` is synced to GitLab by `scripts/sync-labels.mjs`.
5. **Dependency updates**: Dependabot remains for GitHub; `renovate.json`
   (works on both) is added, and a scheduled Renovate job runs on GitLab.
   Enable one tool per platform to avoid duplicate update PRs.

## Consequences

### Positive
- One codebase serves GitHub, GitLab.com and self-managed GitLab.
- Behaviour stays consistent because the logic is shared, not copied.
- Platform-specific gaps are explicit and documented rather than hidden.

### Negative
- Two CI definitions to maintain; a change to pipeline behaviour usually
  needs to be made twice. The shared scripts keep this to the orchestration.
- Some GitHub features have no GitLab equivalent and are replaced by
  approximations (Discussions, Security tab SARIF upload, event-driven
  onboarding bots, `workflow_run` failure alerts). Details are in
  `docs/docs/platforms.md`.
- GitLab jobs that write back to the repo or call the API need access
  tokens (`CI_JOB_TOKEN` is not sufficient); they skip with a warning when
  the token is absent.

## Alternatives Considered

### 1. Maintain a separate GitLab fork
**Pros**: No compromise on either platform.
**Cons**: Guaranteed drift; fixes must be ported by hand.
**Decision**: Rejected.

### 2. Generate both CI configs from one definition (e.g. Dagger, a DSL)
**Pros**: Single pipeline definition.
**Cons**: Adds a build step and a new tool to learn; loses native features
(GitLab reports, GitHub step summaries). Reasonable future step once the
shared scripts cover more of the pipeline.
**Decision**: Deferred.

### 3. Mirror the repo and run CI only on one platform
**Pros**: Zero duplication.
**Cons**: GitLab users do not get native CI, Pages, registry or releases.
**Decision**: Rejected.

## References

- [GitLab CI/CD documentation](https://docs.gitlab.com/ee/ci/)
- [GitHub Actions documentation](https://docs.github.com/actions)
- [Renovate platforms](https://docs.renovatebot.com/modules/platform/)
