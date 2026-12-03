---
sidebar_position: 3
---

# Configuration

Configure GRAPES Hub for your environment and requirements.

## Environment Variables

GRAPES uses `.env` for configuration. Copy `.env.example` to `.env` and customize:

### Container Image Settings

```bash
# Image registry (ghcr.io, registry.gitlab.com, docker.io, etc.)
IMAGE_REGISTRY=ghcr.io

# Your GitHub username/organization or GitLab namespace
IMAGE_OWNER=your-username

# Image name
IMAGE_NAME=grapes/automation-runner

# Image tag
IMAGE_TAG=latest
```

### Documentation Settings

```bash
# Base URL for documentation site
DOCS_BASE_URL=/grapes

# Site title
DOCS_TITLE=GRAPES Hub

# Site URL
DOCS_URL=https://your-username.github.io
```

### Evaluation Settings

```bash
# Provider: ollama, openai, anthropic, azure, bedrock
EVAL_MODEL_PROVIDER=ollama

# Model name (provider-specific)
EVAL_MODEL=llama3.1:8b

# Timeout in milliseconds
EVAL_TIMEOUT_MS=60000

# Maximum concurrent evaluations
EVAL_MAX_CONCURRENCY=5
```

:::note
These four values are checked by `scripts/ci-validate-env.sh` and shown in CI
summaries, but Promptfoo doesn't read them. The models, timeouts and
concurrency an evaluation actually uses are set in `eval/promptfoo.yaml`
(see [Promptfoo Configuration](#promptfoo-configuration) below).
:::

### Provider-Specific Settings

#### Ollama
```bash
# Only needed when Ollama isn't at http://localhost:11434, for example
# `make eval` with Docker Desktop:
OLLAMA_BASE_URL=http://host.docker.internal:11434
```

See [Providers: Reaching Ollama](../evaluation/providers#reaching-ollama).

#### OpenAI
```bash
OPENAI_API_KEY=sk-...
```

#### Anthropic
```bash
ANTHROPIC_API_KEY=sk-ant-...
```

### Security Settings

```bash
# Trivy severity levels to scan
TRIVY_SEVERITY=CRITICAL,HIGH

# SBOM format
SBOM_FORMAT=cyclonedx-json
```

## Promptfoo Configuration

Edit `eval/promptfoo.yaml` to customize evaluations. The keys below are standard
[Promptfoo configuration](https://promptfoo.dev/docs/configuration/reference/).
To check a config without calling a model, run it against the `echo` provider
(see [Providers](../evaluation/providers#no-model-at-all-echo)).

### Add Prompts

```yaml
prompts:
  - id: my-custom-prompt          # test cases select a prompt by this id
    label: 'My Custom Prompt'     # name shown in reports
    raw: |
      You are a helpful assistant.
      {{question}}
```

### Configure Providers

`id` is the Promptfoo provider ID; `label` is the name shown in reports.

```yaml
providers:
  # Ollama (server address from OLLAMA_BASE_URL, default http://localhost:11434)
  - id: ollama:chat:llama3.1:8b
    label: 'Ollama Llama 3.1 8B'
    config:
      temperature: 0.7

  # OpenAI (needs OPENAI_API_KEY)
  - id: openai:<model-id>   # pick from OpenAI's current model list
    label: 'OpenAI'
    config:
      temperature: 0.7

  # Anthropic (needs ANTHROPIC_API_KEY)
  - id: anthropic:messages:<model-id>   # pick from Anthropic's current model list
    label: 'Anthropic'
    config:
      temperature: 0.7
```

### Add Test Cases

Load test cases from JSONL files (one test per line), or write them inline:

```yaml
tests:
  - file://datasets/code-review-samples.jsonl
  - description: 'Explains memoization'
    vars:
      question: 'What is memoization?'
    assert:
      - type: icontains
        value: cache
    prompts: [technical-qa]
```

See [Datasets](../evaluation/datasets) for the line format.

### Add Assertions

`defaultTest` assertions apply to every test, in addition to each test's own `assert` list:

```yaml
defaultTest:
  assert:
    # Response length
    - type: javascript
      value: output.length > 50
      metric: 'Response length check'

    # Keyword presence (case-insensitive)
    - type: icontains
      value: security
      metric: 'Mentions security'

    # Latency (milliseconds)
    - type: latency
      threshold: 30000

    # Cost (USD per test)
    - type: cost
      threshold: 0.50

    # LLM-based grading (needs a grading model; see the Promptfoo docs)
    - type: llm-rubric
      value: Response is technically accurate and helpful
```

### Output and Concurrency

```yaml
# Results file read by make report / baseline-compare / cost-report
outputPath: ./output/latest.json

evaluateOptions:
  maxConcurrency: 3
```

`make eval` and `make eval-local` always write `eval/output/latest.json`
(they pass `-o output/latest.json`), whichever config you run. Choose the
config with `EVAL_CONFIG`, relative to `eval/`:

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
```

## CI/CD Configuration

GRAPES ships both GitHub Actions workflows (`.github/workflows/`) and a GitLab
CI pipeline (`.gitlab-ci.yml`, `.gitlab/ci/`). Platform setup, required tokens
and schedules for GitLab are covered in [GitHub & GitLab](../platforms).

## GitHub Actions Configuration

### Repository Secrets

Add these secrets in GitHub Settings → Secrets and Variables → Actions:

- `OPENAI_API_KEY` (if using OpenAI)
- `ANTHROPIC_API_KEY` (if using Anthropic)
- `GHCR_PAT` (if needed for GHCR authentication)

### Workflow Triggers

Edit workflow files in `.github/workflows/` to customize triggers:

```yaml
on:
  push:
    branches: [main]
  pull_request:
    paths: ['eval/**']
  schedule:
    - cron: '0 2 * * *'  # Nightly at 2 AM
  workflow_dispatch:  # Manual trigger
```

### Workflow Permissions

Adjust permissions as needed:

```yaml
permissions:
  contents: read
  packages: write
  security-events: write
```

## Docusaurus Configuration

Edit `docs/docusaurus.config.js`:

### Site Metadata

```javascript
const config = {
  title: 'Your Site Title',
  tagline: 'Your tagline',
  url: 'https://your-domain.com',
  baseUrl: '/your-base/',
  organizationName: 'your-org',
  projectName: 'your-project',
};
```

### Theme Configuration

```javascript
themeConfig: {
  colorMode: {
    defaultMode: 'light',
    disableSwitch: false,
    respectPrefersColorScheme: true,
  },
  navbar: {
    title: 'Your Title',
    items: [
      // Your navbar items
    ],
  },
}
```

## Advanced Configuration

### Custom Evaluation Scripts

Create custom evaluation logic in `src/evaluation/`:

```python
# src/evaluation/custom_evaluator.py
def evaluate_custom(response, expected):
    # Your custom evaluation logic
    return {
        'score': 0.95,
        'passed': True,
        'details': 'Custom evaluation passed'
    }
```

### Docker Build Arguments

Modify `containers/automation-runner/Dockerfile`:

```dockerfile
ARG NODE_VERSION=26
ARG BASE_IMAGE=node:${NODE_VERSION}-trixie
```

### Makefile Customization

Add custom targets to `Makefile`:

```makefile
.PHONY: my-custom-target

my-custom-target: ## My custom command
	@echo "Running custom command..."
	# Your command here
```

## Next Steps

- [Evaluation Overview](../evaluation/overview) - Learn about evaluations
- [Security Scanning](../cicd/security) - Security configuration
- [Contributing](../contributing) - Contribute to GRAPES
