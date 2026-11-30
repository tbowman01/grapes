---
sidebar_position: 3
---

# Providers

Providers are the models an evaluation runs against. They are configured in the `providers:` list in `eval/promptfoo.yaml`, using [Promptfoo provider IDs](https://promptfoo.dev/docs/providers/).

## Ollama (default)

The only provider enabled out of the box is a local Llama 3.1 8B model served by [Ollama](https://ollama.com):

```yaml
providers:
  - id: ollama-llama
    label: 'Ollama Llama 3.1 8B'
    config:
      model: ollama:chat:llama3.1:8b
      baseUrl: http://host.docker.internal:11434
      temperature: 0.7
```

Local models cost nothing per request, which makes them the right choice while you iterate on prompts and datasets.

```bash
ollama serve
ollama pull llama3.1:8b
make eval          # in the automation-runner container
make eval-local    # or directly with npx promptfoo
```

`baseUrl` points at `host.docker.internal` so the container used by `make eval` can reach Ollama on the host. If you run `make eval-local` on a machine where that hostname doesn't resolve, change it to `http://localhost:11434`.

## Hosted providers

`promptfoo.yaml` contains commented-out entries for OpenAI and Anthropic. Uncomment the one you need and supply its API key as an environment variable.

| Provider | Example model ID | API key variable |
|----------|------------------|------------------|
| OpenAI | `openai:<model-id>` | `OPENAI_API_KEY` |
| Anthropic | `anthropic:messages:<model-id>` | `ANTHROPIC_API_KEY` |

The template does not pin hosted model names, because they go out of date. Replace `<model-id>` with a model from the provider's current model list (see the Promptfoo provider documentation linked above) before you enable an entry.

For local runs, put the keys in `.env` (never commit them). In CI they come from repository secrets on GitHub, or masked CI/CD variables on GitLab (see [Platforms](../platforms)).

Promptfoo also supports Azure OpenAI, Amazon Bedrock and others. Add them the same way, using the ID formats in the Promptfoo documentation.

## Comparing providers

List several providers to run every prompt and dataset against each of them in one evaluation:

```yaml
providers:
  - id: ollama-llama
    config:
      model: ollama:chat:llama3.1:8b
      baseUrl: http://host.docker.internal:11434
  - id: anthropic-claude
    config:
      model: anthropic:messages:<model-id>
```

Results are reported per provider, so you can compare pass rate, latency and cost side by side.

## Providers in CI

The `AI Model Evaluation` workflow (`.github/workflows/evaluate.yml`) runs a matrix over providers and passes `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` from repository secrets.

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
| `latency` | 5000 ms |
| `cost` | $0.50 per test |

Slower or more expensive hosted models may fail these checks even when their answers are good. Adjust the thresholds if they don't suit the providers you enable. Use `make cost-report` to track spend (see [Reports](reports#cost-report)).
