# GRAPES Evaluation Directory

This directory contains all AI model evaluation configurations, datasets, and baselines for GRAPES Hub.

## Structure

```
eval/
├── promptfoo.yaml         # Main evaluation configuration (all 40 test cases)
├── examples/
│   ├── smoke.yaml         # No-model smoke test (echo provider)
│   └── compare-models.yaml  # Two local models on the security dataset
├── datasets/              # Test datasets in JSONL format
│   ├── code-review-samples.jsonl
│   ├── technical-qa-samples.jsonl
│   ├── security-review-samples.jsonl
│   └── performance-review-samples.jsonl
├── baselines/             # Baseline results for comparison
└── output/                # Evaluation results (gitignored)
```

## Quick Start

### Check the pipeline (no model needed)

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
make report
```

### Run Evaluations Locally

```bash
# Using Docker (recommended)
make eval

# Without Docker
make eval-local

# Generate HTML report after evaluation
make report

# Compare against baseline
make baseline-compare

# Generate cost report
make cost-report
```

### Run in CI/CD

Evaluations run automatically:
- On pull requests that modify `eval/**`
- Nightly at 2 AM UTC
- Manually via workflow dispatch

## Configuration

### Promptfoo Configuration (`promptfoo.yaml`)

The main configuration file defines:
- **Prompts**: Test prompts for different use cases
- **Datasets**: Test data in JSONL format
- **Providers**: Model providers to evaluate (Ollama, OpenAI, Anthropic)
- **Assertions**: Quality checks and metrics
- **Output**: Where results are stored

### Adding New Datasets

Create a JSONL file in `datasets/`, one Promptfoo test case per line:

```jsonl
{"description": "qa #1: CI/CD", "vars": {"question": "What is CI/CD?"}, "assert": [{"type": "icontains", "value": "continuous integration"}], "prompts": ["technical-qa"]}
{"description": "review #1: eval", "vars": {"code": "eval(req.query.code)"}, "assert": [{"type": "icontains-any", "value": ["code execution", "injection"]}], "prompts": ["code-review"]}
```

`prompts` names the prompt `id` the case runs against. Then reference the file in `promptfoo.yaml`:

```yaml
tests:
  - file://datasets/your-new-dataset.jsonl
```

See [docs/docs/evaluation/datasets.md](../docs/docs/evaluation/datasets.md) for every field.

## Available Datasets

### 1. Code Review Samples (`code-review-samples.jsonl`)
10 test cases covering:
- Code quality issues
- Runtime errors
- Edge cases
- Memory leaks
- Closure bugs

### 2. Technical Q&A (`technical-qa-samples.jsonl`)
10 test cases covering:
- DevOps concepts (CI/CD, Docker, Kubernetes)
- Web technologies (REST APIs, webhooks)
- Authentication (JWT, sessions)
- Database concepts (SQL vs NoSQL, CAP theorem)
- Programming concepts (memoization)

### 3. Security Review (`security-review-samples.jsonl`)
10 test cases covering:
- SQL injection
- XSS vulnerabilities
- Authentication issues
- Path traversal
- CORS misconfigurations
- Secret exposure
- Open redirects

### 4. Performance Review (`performance-review-samples.jsonl`)
10 test cases covering:
- Algorithm complexity
- Async patterns
- DOM manipulation
- Array operations
- Polling strategies
- Regex optimization
- Bundle size optimization

## Model Providers

`id` is the Promptfoo provider ID and `label` is the name shown in reports.

### Ollama (Default)
Local models via Ollama. Promptfoo reads the server address from `OLLAMA_BASE_URL` (default `http://localhost:11434`):
```yaml
providers:
  - id: ollama:chat:llama3.1:8b
    label: 'Ollama Llama 3.1 8B'
```

### OpenAI
Requires `OPENAI_API_KEY`:
```yaml
providers:
  - id: openai:<model-id>   # pick from OpenAI's current model list
```

### Anthropic
Requires `ANTHROPIC_API_KEY`:
```yaml
providers:
  - id: anthropic:messages:<model-id>   # pick from Anthropic's current model list
```

## Metrics and Assertions

### Default Assertions
Every test gets these from `defaultTest`, plus its own keyword check from the dataset:
- Response length check (minimum 50 characters)
- Word count check (minimum 10 words)
- Latency check (maximum 30 seconds)
- Cost check (maximum $0.50 per test)

### Custom Assertions

Add custom checks in `promptfoo.yaml`:

```yaml
defaultTest:
  assert:
    - type: javascript
      value: output.includes('specific keyword')
      metric: 'Contains required keyword'

    - type: llm-rubric
      value: Response is technically accurate
```

## Viewing Results

### HTML Reports

Generate a visual report:
```bash
make report
# Writes eval/output/report.html; open it in a browser
```

Reports include:
- Pass/fail summary
- Individual test results
- Latency metrics
- Cost tracking

### Baseline Comparison

Compare current results against baseline:
```bash
make baseline-compare
```

This fails (exit status 1) when the pass rate drops more than 10% relative to the baseline. Latency and cost are not compared; use the cost report for spend.

### Cost Tracking

Monitor evaluation costs:
```bash
make cost-report
```

Reports show:
- Total cost across all tests
- Cost by provider
- Cost by day
- Average cost per test

## Creating Baselines

After running evaluations, save results as baseline:

```bash
# Run evaluations
make eval-local

# Copy results to baseline
cp eval/output/latest.json eval/baselines/baseline-$(date +%Y%m%d).json
```

Then compare later runs against it:

```bash
make baseline-compare BASELINE=eval/baselines/baseline-$(date +%Y%m%d).json
```

## Best Practices

1. **Keep datasets small and focused** - Each dataset should test one specific capability
2. **Use meaningful expected values** - Help the AI understand what good looks like
3. **Version control datasets** - Track changes to test data
4. **Store baselines** - Keep baseline results for regression detection
5. **Document prompts** - Add clear labels and descriptions to prompts
6. **Review costs regularly** - Monitor spending with cost reports
7. **Update baselines** - Refresh baselines when improving prompts

## Troubleshooting

### Connection refused (Ollama)
- Check Ollama is running: `curl http://localhost:11434/api/tags`
- With `make eval` on Docker Desktop, set `OLLAMA_BASE_URL=http://host.docker.internal:11434` in `.env`

### "Model not found" error
- Ensure the model is installed (for Ollama: `ollama pull llama3.1:8b`)
- Check the model name matches exactly

### Timeout errors
- Raise the `latency` threshold in `defaultTest` in `promptfoo.yaml` (local models on a CPU are slow)
- Lower `evaluateOptions.maxConcurrency` in `promptfoo.yaml`

### Authentication errors
- Verify API keys are set: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`
- Check keys have proper permissions

### High costs
- Use local models (Ollama) for development
- Reduce test dataset size
- Set cost thresholds in assertions
- Review cost reports regularly

## Resources

- [Promptfoo Documentation](https://promptfoo.dev/docs/intro)
- [GRAPES Roadmap](../docs/vision/roadmap.md)
- [Contributing Guide](../CONTRIBUTING.md)
- [ADR: Use Promptfoo](../.adr/0002-use-promptfoo-for-evaluations.md)
