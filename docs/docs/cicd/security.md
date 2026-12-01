---
sidebar_position: 2
---

# Security Scanning

The `Security Scanning` workflow (`.github/workflows/security-scan.yml`) checks the container image, its dependencies and the repository history.

**When it runs:**

- Weekly on Monday at 06:00 UTC
- On pushes to `main` and on pull requests that change `containers/**`, `requirements.txt` or `package.json`
- Manually, via workflow dispatch

The image build workflow also runs its own Trivy scan after each push to `main` (see [Workflows](workflows#build-and-publish-container-image)).

## Jobs

| Job | Tool | Output |
|-----|------|--------|
| Trivy Security Scan | [Trivy](https://trivy.dev) | Table log, SARIF to the Security tab, JSON artifact |
| Generate SBOM | [Syft](https://github.com/anchore/syft), [Grype](https://github.com/anchore/grype), [Grant](https://github.com/anchore/grant) and Trivy | CycloneDX and SPDX SBOMs, vulnerability scans of the SBOM (Grype SARIF to the Security tab), license policy check |
| Dependency Review | `actions/dependency-review-action` | PR check (pull requests only) |
| Scan for Secrets | [TruffleHog](https://github.com/trufflesecurity/trufflehog) | Verified secrets in the git history |
| Security Summary | | Step summary of the scans above |

### Trivy Security Scan

Scans `ghcr.io/<owner>/<repo>/automation-runner:latest`. If the image can't be pulled, the job builds it locally first. Trivy runs three times:

| Format | Severities | Result |
|--------|-----------|--------|
| Table | CRITICAL, HIGH, MEDIUM | Printed in the job log. Never fails the job (`exit-code: 0`) |
| SARIF | CRITICAL, HIGH | Uploaded to **Security → Code scanning** |
| JSON | CRITICAL, HIGH, MEDIUM, LOW | Artifact `trivy-results`, kept for 90 days |

### Generate SBOM

Syft generates SBOMs of the `:latest` image in CycloneDX (`sbom.cyclonedx.json`) and SPDX (`sbom.spdx.json`) formats. Both are uploaded as the `sbom-reports` artifact, kept for 90 days. Trivy then scans the CycloneDX SBOM for CRITICAL and HIGH vulnerabilities.

The same job then runs two more [Anchore](https://oss.anchore.com/) tools on the image:

- **Grype** scans the SBOM for vulnerabilities in two passes:
  - A **full report** of every match, as a table in the job log and as `grype-results.json`. This includes OS packages from the distroless base that have no fix (`wont-fix` / `not-fixed`). It never fails the job.
  - A **gate** that **fails the job on critical vulnerabilities that have a fix**. Its SARIF contains only fixable findings and goes to **Security → Code scanning** (category `grype`), so alerts there are things you can act on.

  Trivy and Grype use different vulnerability databases, so either can report an issue the other hasn't picked up yet. Running both is deliberate.
- **Grant** checks the licenses of the **npm packages the image ships** (the bundled Promptfoo and the project's production dependencies) against the allow-list in [`.grant.yaml`](https://github.com/tbowman01/grapes/blob/main/.grant.yaml). A license that isn't on the list, such as GPL-3.0 or AGPL-3.0, fails the job. OS packages from the distroless base image are licensed upstream and aren't checked.

Both run through `scripts/anchore-scan.sh`, which pins the Syft, Grype and Grant versions and verifies each download against a SHA-256 recorded in the script. GitLab's `anchore-scan` job runs the same script. Results are uploaded as the `anchore-results` artifact.

To run the checks locally against an image:

```bash
sh scripts/anchore-scan.sh all <image>          # or registry:<image>
GRYPE_FAIL_ON=none GRANT_DRY_RUN=true sh scripts/anchore-scan.sh all <image>   # report only
GRYPE_FAIL_ON=high sh scripts/anchore-scan.sh all <image>   # stricter gate
```

To accept a license finding after review, add the package to `ignore-packages` in `.grant.yaml` with a comment explaining why.

### Dependency Review

Runs only on pull requests. It fails the PR if a dependency change introduces:

- a vulnerability of **high** severity or above, or
- a dependency licensed **GPL-3.0** or **AGPL-3.0**.

:::note
Dependency Review needs the repository's **Dependency graph** to be enabled
(**Settings → Code security and analysis**). Without it, the job fails with
"Dependency review is not supported on this repository".
:::

### Scan for Secrets

TruffleHog scans the full git history (`fetch-depth: 0`) and reports only **verified** secrets, meaning credentials it confirmed are live. This keeps false positives low, but unverifiable secrets aren't reported, so don't rely on it alone.

If a secret is found: revoke or rotate it first, then remove it from the code. Removing it from history doesn't make a leaked credential safe again.

## Viewing results

- **Security → Code scanning:** Trivy and Grype SARIF findings, grouped by severity (filter by tool)
- **Workflow run artifacts:** `trivy-results` (JSON), `sbom-reports` (CycloneDX and SPDX) and `anchore-results` (Grype and Grant)
- **Run summary:** the Security Summary job lists which scans ran

## Action pinning

Third-party actions in the security workflows are pinned to a full commit SHA, with the version in a comment:

```yaml
uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
```

A tag can be moved to different code after you start using it; a commit SHA can't. To upgrade, look up the new release's commit, then update the SHA and the comment together.

## GitLab

GitLab runs the equivalent checks in `.gitlab/ci/security.yml`:

- Trivy produces a `container_scanning` report and JSON artifact.
- Trivy generates the SBOMs.
- Trivy `fs` covers dependency and license review on merge requests.
- GitLab's Secret Detection template replaces TruffleHog.

How results appear depends on your GitLab tier. See [Platforms](../platforms) for the differences.

## Running scans locally

```bash
# Scan the local image
docker build -t automation-runner -f containers/automation-runner/Dockerfile .
trivy image --severity CRITICAL,HIGH automation-runner

# Generate an SBOM
syft automation-runner -o cyclonedx-json > sbom.cyclonedx.json

# Scan for verified secrets
trufflehog git file://. --only-verified
```
