---
sidebar_position: 10
---

# Roadmap

GRAPES Hub follows a 3-year strategic roadmap for AI-powered Git automation on GitHub and GitLab. Year 1 covered November 2025 through December 2026, Year 2 is 2027 and Year 3 is 2028.

## Current Status: Year 1 Complete, GitHub and GitLab Supported 🎉

**GRAPES Hub v1.0.0** was released on 2025-11-12 with all Year 1 objectives completed. In November 2026 GRAPES gained native **GitHub and GitLab** support (including self-managed GitLab), and the docs site went live on 2026-11-30. See [GitHub & GitLab](platforms) for the feature mapping and known gaps.

Year 2 starts in January 2027. None of the original Year 2 feature items has shipped yet, so the plan below starts by fixing the evaluation foundations.

---

## Year 1: Foundation & Core Automation ✅ COMPLETE

Shipped as v1.0.0 on 2025-11-12.

### Q1: Infrastructure Bootstrap ✅ COMPLETED
**Status:** Delivered
**Timeline:** Months 1-3

Deliverables:
- ✅ Repository scaffolding (directory structure, .gitignore, package.json)
- ✅ Core Makefile with basic targets
- ✅ Multi-stage Dockerfile for automation-runner
- ✅ GHCR authentication and image publishing workflow
- ✅ Basic CI/CD pipeline (lint, test, build)
- ✅ Environment configuration (.env management)

### Q2: Evaluation Pipeline MVP ✅ COMPLETED
**Status:** Delivered
**Timeline:** Months 4-6

Deliverables:
- ✅ Promptfoo integration with 3 provider configs (Ollama, OpenAI, Anthropic)
- ✅ 40 evaluation test cases across 4 categories
- ✅ GitHub Actions workflow for automated evaluations
- ✅ Artifact storage for evaluation results
- ✅ Security scanning (Trivy, SBOM, secrets)
- ✅ Cost tracking and baseline comparison

### Q3: Documentation & Observability ✅ COMPLETED
**Status:** Delivered
**Timeline:** Months 7-9

Deliverables:
- ✅ Docusaurus site with initial content
- ✅ GitHub Pages deployment automation
- ✅ ADR auto-indexing script and workflow
- ✅ Evaluation results visualization (HTML reports)
- ✅ Workflow failure monitoring and alerting
- ✅ Contributing guidelines and issue templates

### Q4: Security & Developer Experience ✅ COMPLETED
**Status:** Delivered
**Timeline:** Months 10-12

Deliverables:
- ✅ Dependabot integration for automated updates
- ✅ Pre-commit hooks and code quality gates
- 🟡 OIDC authentication for workflows (partial: permission granted; real OIDC federation planned for Year 2 Q4)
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

## Milestone: GitHub + GitLab Support ✅ COMPLETED
**Status:** Delivered (November 2026)

Not on the original roadmap. Decided in ADR 0003.

Deliverables:
- ✅ GitLab CI/CD pipelines mirroring the GitHub workflows (GitLab.com and self-managed)
- ✅ Shared logic in `scripts/` with automatic provider detection
- ✅ Renovate, stale-issue triage, label and template sync for GitLab
- ✅ GitLab failure alerts, first-time contributor welcome and MR comments
- ✅ Platform guide with feature mapping and documented gaps

From here on, new automation is designed for both platforms. An item is not done until it works on both, or the gap is written down in the platform guide.

---

## Year 2: Intelligence & Scale
**Timeline:** 2027

### Q1: Platform Parity & Evaluation Foundations
**Timeline:** January to March 2027

Planned:
- 🎯 Evaluate all 4 datasets (security and performance are not wired in yet)
- 🎯 Make provider selection work end to end on GitHub and GitLab
- 🎯 Choose hosted models from one place; docs no longer hardcode model names
- 🎯 Make `make test` run the Python tests instead of a failing placeholder
- 🎯 Baseline comparison on latency and cost, not only pass rate, run from CI
- 🎯 Enable the Dependency graph so Dependency Review runs on GitHub
- 🎯 Real evaluation summaries in PR and MR comments

### Q2: AI-Powered Code Review
**Timeline:** April to June 2027

Planned:
- 🎯 Automated PR and MR review comments with LLM analysis
- 🎯 Customizable review rules and prompts
- 🎯 Native status integration (GitHub Checks API, GitLab MR widgets)
- 🎯 Code quality scoring and suggestions
- 🎯 Test coverage analysis and recommendations (stretch)

### Q3: Multi-Model Orchestration
**Timeline:** July to September 2027

Planned:
- 🎯 Ensemble evaluation (compare multiple models)
- 🎯 Cost and token usage tracking in CI, with budgets
- 🎯 A/B testing framework for prompt variations
- 🎯 Regression gate across quality, latency and cost
- 🎯 Model routing based on task complexity (exploratory)

### Q4: Observability, Integrations & Hardening
**Timeline:** October to December 2027

Planned:
- 🎯 Evaluation trend and drift reports published with the docs site
- 🎯 Optional, future: Prometheus-format metrics export
- 🎯 Generic outbound webhook, with Slack and Discord recipes
- 🎯 Multi-arch builds (arm64, amd64)
- 🎯 OIDC federation instead of long-lived provider keys
- 🎯 Spike: generate both CI configs from one definition (deferred in ADR 0003)

**Parked for now:** VS Code extension, REST API, Jira/Linear integration, cost forecasting.

### Where the original Year 2 plan stands

- **Partially delivered:** cost tracking (`scripts/cost-tracker.mjs`) and baseline regression detection (`scripts/baseline-compare.mjs`, pass rate only). Both exist from Year 1 but are not run in CI.
- **Not started:** every other item in the original Year 2 plan. These are rescheduled above.

**Year 2 Success Metrics:**
- All 4 datasets evaluated in CI on both platforms
- Provider choice works end to end for Ollama, OpenAI and Anthropic
- One review script produces comments on both PRs and MRs
- Baseline gate catches regressions in pass rate, latency and cost
- Adoption is measured so Year 3 targets can be set from data

---

## Year 3: Platform & Marketplace (Outlook)
**Timeline:** 2028

An outlook, not a commitment. It will be re-planned in late 2027 using Year 2 results.

### First half (January to June): Easier Adoption

Exploring:
- 🚀 Guided setup instead of hand-editing YAML
- 🚀 One-command bootstrap for GitHub and GitLab
- 🚀 Community-contributed dataset and prompt packs
- 🚀 Template variants for common use cases

### Second half (July to December): Deeper AI Assistance

Exploring:
- 🚀 Automated test generation from code changes
- 🚀 Bug localization and fix suggestions on failed pipelines
- 🚀 Security finding triage and remediation suggestions
- 🚀 Private and air-gapped model hosting guide
- 🚀 Plugin points for custom checks

**Reconsidered:** SaaS hosting, revenue targets, certification programs, SSO/SAML and multi-tenant RBAC were dropped. A template repository inherits identity and access control from the forge it runs on.

**Year 3 Success Metrics:**
- A new team goes from fork to first evaluation run in under 15 minutes on either platform
- Dataset and prompt contributions from outside the core team
- Documented, repeatable air-gapped setup

---

## Critical Success Factors

1. **Start Small, Ship Fast** - Deliver value incrementally
2. **Community First** - Early adopter feedback over perfect features
3. **Security by Default** - Never compromise on supply chain security
4. **Documentation = Product** - If it's not documented, it doesn't exist
5. **Open Source DNA** - Transparent roadmap, public issues, community governance
6. **Both Platforms, One Codebase** - Shared logic in `scripts/`, thin adapters per platform, gaps documented

---

## Get Involved

Want to contribute to the roadmap?

- [Open an Issue](https://github.com/tbowman01/grapes/issues) - Suggest features
- [Discussions](https://github.com/tbowman01/grapes/discussions) - Share ideas
- [Contributing Guide](contributing) - Start contributing

---

**Last Updated:** 2026-11-30
