# GRAPES Roadmap Vision 2025-2028

**Document Status:** Active
**Created:** 2025-11-11
**Last Updated:** 2026-11-30

> Year 1 covered November 2025 through December 2026. Year 2 is the calendar year
> **2027** and Year 3 is **2028**. December 2026 is a short bridge for the "Immediate
> Next Steps" below. This file was `roadmap-2025-2027.md` before the 2026-11-30 refresh.

---

## Current State Assessment 📍

**Status: v1.0.0 SHIPPED, GITHUB AND GITLAB SUPPORTED** (as of 2026-11-30)

The concept-phase gaps listed in the first draft are closed. The repository now has
workflows, a container image, scripts, an evaluation config, ADRs and a docs site.

### What exists:
- ✅ Year 1 complete: released as v1.0.0 on 2025-11-12 (`249694c`, `fcd3fb5`, `a0af7ad`, `d13b725`)
- ✅ GitHub and GitLab (including self-managed) supported natively, per
  [ADR 0003](../../.adr/0003-support-github-and-gitlab.md) (`0aa3e8a`, `17def1e`, merged in #1)
- ✅ Docs site builds and is live at https://tbowman01.github.io/grapes/ (2026-11-30, #19)
- ✅ Trivy action pinned by commit SHA, ADR index status parsing fixed (#16)
- ✅ Docs accuracy pass (this refresh): README tree and run steps match the repo, the missing
  `scripts/run-eval.sh` reference is replaced by `make eval-local`, and hardcoded hosted model
  IDs are replaced by `<model-id>` placeholders in the docs and the commented provider examples

### What is still thin:
- ❌ `eval/promptfoo.yaml` evaluates 2 of the 4 datasets; the security and performance
  datasets exist but are not wired in
- ❌ `EVAL_MODEL_PROVIDER` is not read by anything under `eval/`, and `evaluate.yml` has a fixed
  matrix of `[ollama]`, so the dispatch `provider` input does nothing
- ❌ `scripts/baseline-compare.mjs` compares pass rate only (no latency or cost), and it, the
  report generator and the cost tracker run from `make` targets, not from CI
- ❌ `make test` runs `npm test`, which is a placeholder that always fails; the Python tests
  in `tests/` are not wired to it
- ❌ PR and MR evaluation comments are status stubs (`evaluate.yml`, `scripts/gitlab-mr-comment.mjs`)
  with no results in them
- ❌ Dependency Review needs the repository's Dependency graph switched on (documented in
  `docs/docs/cicd/security.md`)
- ❌ Images are built for `linux/amd64` only (`build-image.yml`, `release.yml`)

**Reality Check:** Year 1 shipped a day after the plan was written. The history then
shows no commits until the GitLab work (2026-11-27), which was not on the original
roadmap. None of the original Year 2 feature items has shipped yet. The plan below
starts there.

---

## Strategic Roadmap Vision 🎯

### **YEAR 1: Foundation & Core Automation** ✅ COMPLETE
Planned for Nov 2025 - Dec 2026; **shipped as v1.0.0 on 2025-11-12**.

**Q1: Infrastructure Bootstrap** (Months 1-3) - `249694c`
- ✅ Repository scaffolding (directory structure, .gitignore, package.json)
- ✅ Core Makefile with basic targets
- ✅ Multi-stage Dockerfile for automation-runner
- ✅ GHCR authentication and image publishing workflow
- ✅ Basic CI/CD pipeline (lint, test, build)
- ✅ Environment configuration (.env management)

**Q2: Evaluation Pipeline MVP** (Months 4-6) - `fcd3fb5`
- ✅ Promptfoo integration with 2-3 provider configs (Ollama, OpenAI, Anthropic)
  (Ollama is active; the OpenAI and Anthropic configs ship commented out)
- ✅ Sample evaluation datasets and baselines (4 datasets, 40 cases)
- ✅ GitHub Actions workflow for automated evaluations
- ✅ Artifact storage for evaluation results
- ✅ Basic security scanning (Trivy image scans)
- ✅ SBOM generation with Syft

**Q3: Documentation & Observability** (Months 7-9) - `a0af7ad`
- ✅ Docusaurus site with initial content
  (first built and published 2026-11-30, after the missing sidebar pages were added in #19)
- ✅ GitHub Pages deployment automation
- ✅ ADR auto-indexing script and workflow
- ✅ Evaluation results visualization (static HTML reports)
- ✅ Basic monitoring/alerting for failed workflows
- ✅ Contributing guidelines and issue templates

**Q4: Security & Developer Experience** (Months 10-12) - `d13b725`
- ✅ Dependabot OR Renovate integration (Dependabot for GitHub; Renovate added later for
  GitLab, per ADR 0003)
- ✅ Pre-commit hooks and code quality gates
- 🟡 Least-privilege OIDC authentication for workflows
  (partial: `id-token: write` is granted in `build-image.yml`, `release.yml` and
  `docs-deploy.yml`, but registry login still uses `GITHUB_TOKEN`; real OIDC
  federation is carried to Year 2 Q4)
- ✅ Wiki support and docs-to-wiki sync
- ✅ Developer onboarding automation
- ✅ First stable release (v1.0.0)

**Year 1 Success Metrics:**
- Functional template repository ready for adoption
- 3+ evaluation providers supported
- Under 5 minutes of setup time for new users
- Security scans passing on all images
- Documentation site live and maintained

---

### **MILESTONE: GitHub + GitLab native support** ✅ DELIVERED (Nov 2026)
Not on the original roadmap. Decided in
[ADR 0003](../../.adr/0003-support-github-and-gitlab.md) (2026-11-27).

- ✅ GitLab CI/CD (`.gitlab-ci.yml`, `.gitlab/ci/*.yml`) mirroring the GitHub workflows,
  including self-managed GitLab (`0aa3e8a`)
- ✅ Shared logic in `scripts/`, with provider detection in `scripts/lib/git-provider.sh`
  and `docs/repo-info.cjs`
- ✅ Renovate for GitLab, gitlab-triage stale handling, template and label sync scripts
- ✅ GitLab failure alerts, first-time contributor welcome and MR comments (`17def1e`)
- ✅ Platform guide with feature mapping and documented gaps (`docs/docs/platforms.md`)

**Going forward:** new automation is designed for both platforms. Behaviour goes in
`scripts/`; each forge gets a thin adapter. A roadmap item is not done until it works
on both, or the gap is written down in `platforms.md`.

---

### **YEAR 2: Intelligence & Scale** (2027)

Year 2 starts in January 2027. The original quarters are re-planned around the gaps above:
fix the evaluation foundations first, then build review and orchestration on top.

**Q1: Platform Parity & Evaluation Foundations** (Jan - Mar 2027)
- 🎯 Wire the security and performance datasets into `eval/promptfoo.yaml` (all 4 evaluated)
- 🎯 Make provider selection real: `EVAL_MODEL_PROVIDER` and the dispatch/pipeline input
  choose the Promptfoo provider on GitHub and GitLab; drop the fixed `[ollama]` matrix
- 🎯 Choose hosted models from one place (config or env override); docs and examples no
  longer hardcode model names
- 🎯 Make `make test` real: run the Python tests in `tests/`, replacing the failing `npm test` placeholder
- 🎯 Extend baseline comparison to latency and cost, and run it from CI on both platforms
- 🎯 Enable the Dependency graph on the GitHub repo so Dependency Review runs
- 🎯 Real evaluation summaries (pass rate, cost) in PR and MR comments, replacing the stubs

**Q2: AI-Powered Code Review** (Apr - Jun 2027) - was Y2 Q1
- 🎯 Automated PR/MR review comments with LLM analysis, from one shared script and a thin
  adapter per platform
- 🎯 Customizable review rules/prompts (repo-level config)
- 🎯 Native status integration: GitHub Checks API and GitLab MR widgets / code quality report
- 🎯 Code quality scoring and suggestions
- 🎯 Test coverage analysis and recommendations (stretch)

**Q3: Multi-Model Orchestration** (Jul - Sep 2027) - was Y2 Q2
- 🎯 Ensemble evaluation (compare multiple models side by side in one run)
- 🎯 Cost and token usage tracking in CI, with budgets that fail the job
- 🎯 A/B testing for prompt variations
- 🎯 Regression gate across quality, latency and cost (builds on Q1)
- 🎯 Model routing based on task complexity (exploratory; keep only if ensembles show a payoff)

**Q4: Observability, Integrations & Hardening** (Oct - Dec 2027) - was Y2 Q3 + Q4, slimmed
- 🎯 Evaluation trend and drift reports published with the docs site (static, no server to run)
- 🎯 Optional, future: metrics export in Prometheus format for teams that already run Grafana
- 🎯 Generic outbound webhook for results, with Slack/Discord/Teams as documented recipes
- 🎯 Multi-arch image builds (amd64 + arm64) on both platforms
- 🎯 OIDC federation instead of long-lived provider keys, where the forge supports it
  (GitHub OIDC, GitLab ID tokens); carried from Year 1 Q4
- 🎯 Spike: generate both CI configs from one definition (deferred in ADR 0003)
- 🎯 OpenSSF Best Practices badge (passing level)

**Parked for now, revisit on demand:** VS Code extension, REST API, Jira/Linear issue
creation, cost forecasting. They are large for a template project and have no requester yet.
Grafana-style dashboards stay an optional future add-on.

**Year 2 Success Metrics:**
- All 4 datasets evaluated in CI on both GitHub and GitLab
- Provider choice works end to end for Ollama, OpenAI and Anthropic
- One review script produces comments on both PRs and MRs
- Baseline gate catches regressions in pass rate, latency and cost
- `platforms.md` stays accurate: gaps are listed, parity changes are reviewed
- Adoption is measured (forks, template uses, issues from outside contributors) so Year 3
  targets can be set from data; the original "10+ organizations" and "90% accuracy vs human
  reviews" targets had no baseline and are dropped

---

### **YEAR 3: Platform & Marketplace** (2028) - OUTLOOK

An outlook, not a commitment. It will be re-planned in Q4 2027 using Year 2 results.

**H1 (Jan - Jun 2028): Easier Adoption**
- 🚀 Guided setup for new users (a configuration wizard or generator instead of hand-editing YAML)
- 🚀 One-command bootstrap for GitHub and GitLab (variables, schedules, labels);
  other forges only if someone asks, via the existing provider abstraction
- 🚀 Community-contributed dataset and prompt packs, with a review checklist
- 🚀 Template variants for common use cases

**H2 (Jul - Dec 2028): Deeper AI Assistance**
- 🚀 Automated test generation from code changes
- 🚀 Bug localization and fix suggestions on failed pipelines
- 🚀 Security finding triage and remediation suggestions (suggest, never auto-merge)
- 🚀 Private and air-gapped model hosting guide (builds on Ollama support)
- 🚀 Plugin points for custom checks

**Reconsidered:** SaaS hosting, ARR targets, certification and partner programs,
SSO/SAML, multi-tenant RBAC and SLA guarantees were dropped from the plan. A template
repository inherits identity and access control from the forge it runs on. These return
only if there is demand a template cannot serve.

**Year 3 Success Metrics:**
- A new team goes from fork to first evaluation run in under 15 minutes on either forge
- Dataset and prompt contributions from people outside the core team
- Documented, repeatable air-gapped setup
- A project the community can maintain without the original author

---

## Original Year 2 Plan: Where Each Item Stands (2026-11-30)

Status is based on the repository, not on intent. "Not started" means no code, config or
docs for it exist.

| Original item | Status | Evidence | Now |
|---|---|---|---|
| Y2 Q1 PR review comments with LLM analysis | Not started | PR/MR comments are static stubs: `evaluate.yml` (github-script step), `scripts/gitlab-mr-comment.mjs` posts a file | Q2 2027 |
| Code quality scoring and suggestions | Not started | No scoring code | Q2 2027 |
| Test coverage analysis | Not started | None | Q2 2027, stretch |
| GitHub Checks API integration | Not started | No Checks API calls | Q2 2027, now also GitLab equivalents |
| Customizable review rules/prompts | Not started | Only the fixed eval prompts in `eval/promptfoo.yaml` | Q2 2027 |
| Y2 Q2 Ensemble evaluation | Not started | Only one provider active in `eval/promptfoo.yaml` | Q3 2027 |
| Model routing | Not started | None | Q3 2027, exploratory |
| Cost optimization and token tracking | Partial | `scripts/cost-tracker.mjs`, `make cost-report`, a `cost` assertion in `eval/promptfoo.yaml` (Y1 Q2, `fcd3fb5`); not run in CI, no token counts | Q3 2027 |
| A/B testing for prompts | Not started | None | Q3 2027 |
| Regression detection against baselines | Partial | `scripts/baseline-compare.mjs` (pass rate only), `make baseline-compare`, a single example baseline; not run in CI | Q1 2027 (latency/cost, CI), Q3 2027 (gate) |
| Y2 Q3 Grafana/Prometheus metrics | Not started | None | Optional future; Q4 2027 at the earliest |
| Evaluation drift detection and alerting | Not started | No history is stored between runs | Q4 2027, as static trend reports |
| Performance benchmarking dashboard | Not started | `scripts/generate-report.mjs` is a single-run HTML report (Y1) | Q4 2027, with trend reports |
| Cost analysis and forecasting | Not started | Analysis only, in `cost-tracker.mjs` | Forecasting parked |
| Real-time workflow status indicators | Not started | Failure alerts exist (`workflow-failure-alert.yml`, GitLab `pipeline-failure-alert`) but are Y1 | Dropped; covered by alerts |
| Y2 Q4 Slack/Discord notifications | Not started | None | Q4 2027, as webhook recipes |
| Jira/Linear issue creation | Not started | None | Parked |
| VS Code extension | Not started | None | Parked |
| REST API | Not started | None | Parked |
| Webhook support | Not started | None | Q4 2027 (outbound) |
| Multi-arch builds (arm64, amd64) | Not started | `platforms: linux/amd64` in `build-image.yml` and `release.yml` | Q4 2027 |

Not on the original plan but delivered in Year 2: multi-platform support (see milestone
above) and the 2026-11-30 hardening fixes (#16, #19, #22).

---

## Critical Success Factors 🔑

1. **Start Small, Ship Fast** - Year 1 shipped in a day; keep scopes small enough to finish
2. **Community First** - Early adopter feedback > perfect features
3. **Security by Default** - Never compromise on supply chain security
4. **Documentation = Product** - If it's not documented, it doesn't exist
5. **Open Source DNA** - Transparent roadmap, public issues, community governance
6. **Both Forges, One Codebase** - Shared logic in `scripts/`, thin adapters, documented gaps (ADR 0003)
7. **Say What Is Done** - Mark an item delivered only when the repo shows it

---

## Immediate Next Steps (December 2026, before Year 2 starts) 🏃

1. Add the security and performance datasets to `eval/promptfoo.yaml`
2. Make `EVAL_MODEL_PROVIDER` and the dispatch/pipeline provider input choose the provider
3. Choose hosted models from one config or env setting
4. Add latency and cost checks to `scripts/baseline-compare.mjs` and call it from CI
5. Replace the placeholder `npm test` behind `make test` with the Python tests
6. Enable the Dependency graph in the GitHub repository settings
7. Open tracking issues for the Year 2 Q1 items using the `roadmap: year2` label

---

## Revision History

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2025-11-11 | 0.1 | Initial roadmap draft | Claude |
| 2026-11-30 | 1.0 | Year 1 marked complete (v1.0.0, 2025-11-12); GitHub + GitLab milestone added; Year 2 (2027) re-planned with a carry-over ledger; Year 3 (2028) reduced to an outlook; file renamed from `roadmap-2025-2027.md` | Claude |
