# Security Policy

## Supported versions

GRAPES Hub is a template repository. Security fixes land on the `main` branch, and only `main` is supported.

| Version | Supported |
|---------|-----------|
| `main` | ✅ |
| Older commits and forks | ❌ (update from `main`) |

If you created your own repository from this template, pull fixes from `main` into your copy.

## Reporting a vulnerability

**Please don't report security issues in public issues, pull requests or discussions.**

Report them privately through GitHub's private vulnerability reporting:

**[Report a vulnerability](https://github.com/tbowman01/grapes/security/advisories/new)** (Security tab → *Report a vulnerability*)

This applies to the [GitLab mirror](https://gitlab.com/tbowman01/grapes) too: GitHub is the primary repository, so report there.

Please include:

- What's affected: file, workflow, CI job, container image tag or commit
- How to reproduce it, or a proof of concept
- The impact you expect, such as secret exposure, code execution in CI, or a supply-chain risk
- Whether it's already public, and any disclosure deadline you're working to

## What to expect

This project is maintained on a best-effort basis. The maintainer aims to:

- acknowledge your report within **7 days**
- give an initial assessment within **14 days**
- coordinate a fix and a GitHub Security Advisory, crediting you unless you prefer otherwise

Please allow time for a fix to land on `main` before you disclose publicly.

## Scope

**In scope:**

- GitHub Actions workflows (`.github/workflows/`) and GitLab CI (`.gitlab-ci.yml`, `.gitlab/ci/`), for example script injection, excessive permissions, or secrets exposed to untrusted code
- Scripts in `scripts/`
- The `automation-runner` container image and its Dockerfile
- The evaluation configuration and the documentation site

**Out of scope** (report these upstream):

- Vulnerabilities in third-party actions, base images, Promptfoo, or model providers, unless this repository uses them in an unsafe way
- Findings that depend on a fork or copy having changed the template's defaults

## How this repository is protected

- Secret scanning with push protection, and TruffleHog in CI
- Trivy image and SBOM scanning, and Dependency Review on pull requests
- Syft SBOMs, Grype vulnerability scanning and a Grant license policy (`.grant.yaml`), on GitHub and GitLab
- Every GitHub Action is pinned to a commit SHA (Dependabot keeps the pins current)
- Dependabot version updates for Actions, npm, pip and Docker

See [Security Scanning](docs/docs/cicd/security.md) for details.
