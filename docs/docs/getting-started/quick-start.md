---
sidebar_position: 2
---

# Quick Start

Get up and running with GRAPES Hub in minutes.

## Check Your Setup (no model needed)

Before installing a model, run the smoke test. It uses Promptfoo's `echo`
provider, so it needs nothing beyond Node.js (or Docker):

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
make report
```

All three tests should pass. The [Your first evaluation](../guides/first-evaluation)
guide walks through this run and what it produces.

## Run Your First Model Evaluation

### 1. Start Ollama (if using local models)

```bash
ollama serve
```

In a new terminal:
```bash
ollama pull llama3.1:8b
```

### 2. Run Evaluation

```bash
# Run evaluations locally (without Docker)
make eval-local

# Or run with Docker container
make eval
```

This runs all 40 test cases in `eval/datasets/` against the model and writes
`eval/output/latest.json`. If any test fails, Promptfoo exits with status 100,
so `make` reports an error even though the results file was written.

### 3. View Results

```bash
# Generate HTML report
make report

# Open in browser (xdg-open on Linux)
open eval/output/report.html
```

For a closer look at each response, run `npx promptfoo@latest view` from the
`eval/` directory to open Promptfoo's own results viewer.

## Your First Custom Evaluation

### Create a Dataset

Create `eval/datasets/my-test.jsonl`, one test case per line:

```jsonl
{"description": "my-test #1: REST", "vars": {"question": "What is REST?"}, "assert": [{"type": "icontains-any", "value": ["http", "stateless"]}], "prompts": ["technical-qa"]}
{"description": "my-test #2: async/await", "vars": {"question": "Explain async/await"}, "assert": [{"type": "icontains", "value": "promise"}], "prompts": ["technical-qa"]}
```

### Update Configuration

Edit `eval/promptfoo.yaml`:

```yaml
tests:
  - file://datasets/code-review-samples.jsonl
  # ...the other datasets...
  - file://datasets/my-test.jsonl  # Add your dataset
```

See [Datasets](../evaluation/datasets) for every field in the line format.

### Run Evaluation

```bash
make eval-local
make report
```

## Common Workflows

### Build and Push Image

```bash
# Build container image
make image

# Push to registry (requires authentication)
make push
```

### Security Scanning

```bash
# Generate SBOM
make sbom

# Run vulnerability scan
make scan
```

### Cost Tracking

```bash
# Run evaluations
make eval-local

# Generate cost report
make cost-report
```

### Baseline Comparison

```bash
# Run evaluations
make eval-local

# Create baseline
cp eval/output/latest.json eval/baselines/baseline-$(date +%Y%m%d).json

# Later, compare against it
make baseline-compare BASELINE=eval/baselines/baseline-$(date +%Y%m%d).json
```

The [Catch a prompt regression](../guides/regression-gate) guide shows this
gate failing on a real change.

## Available Make Targets

```bash
make help          # Show all available commands
make setup         # Initial setup
make image         # Build container image
make push          # Push image to registry
make eval          # Run evaluations (Docker; EVAL_CONFIG=... to pick a config)
make eval-local    # Run evaluations (local; EVAL_CONFIG=... to pick a config)
make report        # Generate HTML report
make cost-report   # Generate cost report
make baseline-compare  # Compare against a baseline (BASELINE=...)
make sbom          # Generate SBOM
make scan          # Security scan
make lint          # Run linter
make format        # Format code
make test          # Run Node and Python unit tests
make clean         # Clean build artifacts
```

## GitHub Actions

GRAPES includes pre-configured workflows:

### Automatic Triggers

- **build-image.yml** - Builds on push to main
- **evaluate.yml** - Runs on PR to eval/**
- **security-scan.yml** - Runs weekly
- **housekeeping.yml** - Runs daily

### Manual Triggers

All workflows support manual dispatch:

1. Go to **Actions** tab in GitHub
2. Select workflow
3. Click **Run workflow**

## GitLab CI

The same automation runs on GitLab through `.gitlab-ci.yml`:

- **build-image** - Builds on push to the default branch and on tags
- **evaluate** - Runs on merge requests touching `eval/**` and nightly
- **trivy-container-scan / sbom** - Run after each image build and weekly
- **pages** - Publishes the docs site to GitLab Pages

Scheduled jobs are enabled by creating pipeline schedules with a `SCHEDULE`
variable. Run a pipeline manually from **Build → Pipelines → Run pipeline**.
See [GitHub & GitLab](../platforms) for the full setup.

## Next Steps

- [Guides](../guides/first-evaluation) - Worked examples with real use cases
- [Configuration Guide](configuration) - Customize settings
- [Evaluation Overview](../evaluation/overview) - Deep dive into evaluations
- [CI/CD Workflows](../cicd/workflows) - Understand automation
