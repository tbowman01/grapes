---
sidebar_position: 3
---

# Compare models on security review

**Use case:** you want a local model to help review pull requests for security problems, and you need to choose between two candidates. Instead of trying each on a few snippets by hand, run both against the same 10 known vulnerabilities and compare how many each one names.

**Time:** 15–30 minutes, most of it model downloads and inference. **Needs:** [Ollama](https://ollama.com), about 10 GB of disk for the two models, and Node.js 26+ (or Docker).

## What gets tested

`eval/examples/compare-models.yaml` runs the code review prompt from `promptfoo.yaml` against `eval/datasets/security-review-samples.jsonl` with two providers:

```yaml
providers:
  - id: ollama:chat:llama3.1:8b
    label: 'Llama 3.1 8B'
    config:
      temperature: 0
  - id: ollama:chat:qwen2.5-coder:7b
    label: 'Qwen2.5 Coder 7B'
    config:
      temperature: 0

tests:
  - file://../datasets/security-review-samples.jsonl
```

Each of the 10 cases is a short snippet with one vulnerability (SQL injection, a hardcoded JWT secret, path traversal, permissive CORS, XSS, plaintext passwords, a client-trusted role check, `eval` on user input, an open redirect, a logged private key). A case passes when the review names the issue, for example:

```json
{"description": "security-review #9: const url = req.query.redirect; res.redirect(url);", "assert": [{"type": "icontains-any", "value": ["open redirect", "allowlist", "whitelist"]}]}
```

Every case runs against both models, so the run produces 20 results. `temperature: 0` makes each model's answers as repeatable as possible, so a difference between models isn't just noise from sampling.

## 1. Get the models

```bash
ollama serve            # if it isn't already running
ollama pull llama3.1:8b
ollama pull qwen2.5-coder:7b
```

You can use any two models you have (`ollama list`): edit the two `id` lines, keeping the `ollama:chat:` prefix.

## 2. Run the comparison

```bash
make eval-local EVAL_CONFIG=examples/compare-models.yaml
```

`maxConcurrency: 1` in the config sends one request at a time, so the two models don't compete for memory. If a model answers too slowly for the 60-second `latency` check, raise its threshold in the config.

With `make eval` on Docker Desktop (macOS, Windows), set `OLLAMA_BASE_URL=http://host.docker.internal:11434` in `.env` first so the container can reach Ollama.

## 3. Read the results

```bash
make report
make cost-report
```

The HTML report lists all 20 results; each row names its provider, so compare the `✓ PASS` count for each. `make cost-report` prints a per-provider block with the number of tests each ran (and $0.0000 for local models).

For side-by-side answers, Promptfoo's viewer shows both models' reviews of each snippet in one row:

```bash
cd eval && npx promptfoo@latest view
```

## 4. Decide

- **Pass count first.** The model that names more of the 10 vulnerabilities is the stronger reviewer on this kind of code.
- **Then read the misses.** A miss may be a wrong answer, or a right answer in words the keywords don't cover (for example "unsanitized redirect target" instead of "open redirect"). If it's the latter, add the phrase to that case's `value` list in the dataset, and both models benefit equally on the next run.
- **Then latency.** If both models score alike, the faster one is cheaper to run in CI.

Ten cases are enough to spot a clear gap, not to separate two close models. If the counts are within a case or two, add cases from your own codebase's past security fixes (see [Datasets](../evaluation/datasets)) before deciding.

## 5. Use the winner

Set the chosen model as the provider in `eval/promptfoo.yaml`, then record a baseline from it so later prompt changes are checked against it (see [Catch a prompt regression](regression-gate)).

To compare a hosted model instead, add it as a provider (for example `anthropic:messages:<model-id>` with `ANTHROPIC_API_KEY` set; see [Providers](../evaluation/providers#hosted-providers)). `make cost-report` then shows what the run cost per provider.

## Next steps

- [Providers](../evaluation/providers): provider IDs and how Promptfoo reaches Ollama
- [Datasets](../evaluation/datasets): add your own security cases
