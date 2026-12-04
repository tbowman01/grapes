---
sidebar_position: 3
---

# Providers

Providers are the models an evaluation runs against. They are configured in the `providers:` list in `eval/promptfoo.yaml`. Each entry's `id` is a [Promptfoo provider ID](https://promptfoo.dev/docs/providers/), and `label` is the name shown in reports.

## Ollama (default)

The only provider enabled out of the box is a local Llama 3.1 8B model served by [Ollama](https://ollama.com):

```yaml
providers:
  - id: ollama:chat:llama3.1:8b
    label: 'Ollama Llama 3.1 8B'
    config:
      temperature: 0.7
```

Local models cost nothing per request, which makes them the right choice while you iterate on prompts and datasets.

```bash
ollama serve
ollama pull llama3.1:8b
make eval-local    # directly with npx promptfoo
make eval          # or in the automation-runner container
```

### Reaching Ollama

Promptfoo reads the Ollama server address from the `OLLAMA_BASE_URL` environment variable and defaults to `http://localhost:11434`.

| How you run | Ollama address | What to set |
|-------------|----------------|-------------|
| `make eval-local` | `localhost` | Nothing |
| `make eval` on Linux | `localhost` (the container uses the host network) | Nothing |
| `make eval` with Docker Desktop (macOS, Windows) | The host, seen from the container | `OLLAMA_BASE_URL=http://host.docker.internal:11434` in `.env` |
| Ollama on another machine or port | That address | `OLLAMA_BASE_URL=http://<host>:<port>` |

`make eval` passes `OLLAMA_BASE_URL` into the container when it is set.

## Hosted providers

`promptfoo.yaml` contains commented-out entries for OpenAI and Anthropic. Uncomment the one you need, replace `<model-id>`, and supply its API key as an environment variable.

| Provider | Provider ID | API key variable |
|----------|-------------|------------------|
| OpenAI | `openai:<model-id>` | `OPENAI_API_KEY` |
| Anthropic | `anthropic:messages:<model-id>` | `ANTHROPIC_API_KEY` |

The template does not pin hosted model names, because they go out of date. Replace `<model-id>` with a model from the provider's current model list (see the Promptfoo provider documentation linked above) before you enable an entry.

For local runs, put the keys in `.env` (never commit them); `make eval` passes them into the container when they are set. In CI they come from repository secrets on GitHub, or masked CI/CD variables on GitLab (see [Platforms](../platforms)).

Promptfoo also supports Azure OpenAI, Amazon Bedrock and others. Add them the same way, using the ID formats in the Promptfoo documentation.

## No model at all: `echo`

Promptfoo's built-in `echo` provider returns the rendered prompt as its output. It needs no model, no network and no API key, so it is useful for checking your setup, CI wiring and report pipeline. `eval/examples/smoke.yaml` uses it; see [Your first evaluation](../guides/first-evaluation).

You can also run any config against `echo` to check that its tests load, without calling a model:

```bash
cd eval && npx promptfoo@latest eval -c promptfoo.yaml --providers echo
```

Most keyword checks fail in that run (the output is the prompt, not a review); the point is the number of test rows and that nothing errors.

## Comparing providers

List several providers to run every prompt and dataset against each of them in one evaluation:

```yaml
providers:
  - id: ollama:chat:llama3.1:8b
    label: 'Llama 3.1 8B'
  - id: ollama:chat:qwen2.5-coder:7b
    label: 'Qwen2.5 Coder 7B'
```

Every result row records its provider, so the HTML report and `make cost-report` show pass/fail, latency and cost per provider. `eval/examples/compare-models.yaml` is a ready-made comparison; see [Compare models on security review](../guides/compare-models).

## Providers in CI

The `AI Model Evaluation` workflow (`.github/workflows/evaluate.yml`) runs a matrix over providers and passes `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` from repository secrets.

CI runners have no Ollama server of their own. Unless the `OLLAMA_BASE_URL` repository variable (GitHub) or CI/CD variable (GitLab) points at one the runner can reach, the job runs the no-model smoke test (`eval/examples/smoke.yaml`) instead of the full evaluation, and says so in the job summary.

:::note
The matrix is currently fixed to `[ollama]`. The workflow's manual-dispatch
`provider` input is defined but not yet wired into the matrix, so choosing
`openai` or `anthropic` there still runs the Ollama configuration. To evaluate
a hosted provider in CI, enable it in `promptfoo.yaml` and set the matching
secret.
:::

## Cost and latency limits

Every test inherits these assertions from `defaultTest` in `promptfoo.yaml`:

| Assertion | Threshold |
|-----------|-----------|
| `latency` | 30000 ms |
| `cost` | $0.50 per test |

The latency limit is set for local models, which can take well over 5 seconds to write a code review on a CPU. Tighten it for hosted models if response time matters to you. Use `make cost-report` to track spend (see [Reports](reports#cost-report)).
