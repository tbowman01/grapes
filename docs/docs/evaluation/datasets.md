---
sidebar_position: 2
---

# Datasets

Evaluation datasets live in `eval/datasets/` as [JSONL](https://jsonlines.org/) files: one JSON object per line, one Promptfoo test case per object.

## Included datasets

| File | Cases | Prompt | Covers |
|------|-------|--------|--------|
| `code-review-samples.jsonl` | 10 | `code-review` | Code quality, runtime errors, edge cases, memory leaks, closure bugs |
| `security-review-samples.jsonl` | 10 | `code-review` | SQL injection, XSS, hardcoded secrets, path traversal, CORS, open redirects |
| `performance-review-samples.jsonl` | 10 | `code-review` | Algorithmic complexity, sequential `await`, DOM thrashing, polling, regex, bundle size |
| `technical-qa-samples.jsonl` | 10 | `technical-qa` | CI/CD, Docker vs Kubernetes, REST, webhooks, JWT, SQL vs NoSQL, CAP theorem |

All four are listed under `tests:` in `eval/promptfoo.yaml`, so `make eval` / `make eval-local` runs all 40 cases.

## Record format

Each line is a test case with a description, the variables the prompt needs, its own assertion, and the prompt it runs against:

```json
{"description": "security-review #9: const url = req.query.redirect; res.redirect(url);", "vars": {"code": "const url = req.query.redirect; res.redirect(url);", "expected": "Open redirect vulnerability! ..."}, "assert": [{"type": "icontains-any", "value": ["open redirect", "allowlist", "whitelist"], "metric": "Names the expected issue"}], "prompts": ["code-review"]}
```

| Field | Purpose |
|-------|---------|
| `description` | Name shown in the HTML report and the Promptfoo viewer. |
| `vars` | Values substituted into the prompt. `code` fills `{{code}}` in the `code-review` prompt; `question` fills `{{question}}` in `technical-qa`. |
| `vars.expected` | A reference answer written by a person. It isn't used in the prompt or scored; it documents what a good answer says and is where the keywords in `assert` come from. |
| `assert` | This case's own check. `icontains-any` passes when the response mentions at least one of the keywords (case-insensitive), so the model must name the actual issue. |
| `prompts` | Which prompt (by `id` in `promptfoo.yaml`) the case runs against. Without it, every case would also run against every other prompt. |

Every case also gets the `defaultTest` assertions from `promptfoo.yaml` (minimum length, minimum word count, latency and cost limits). A case passes only when all of its assertions pass.

:::tip Keyword checks are a floor, not a grade
A keyword match shows that the model named the right problem, not that its advice is good. For a judgement of quality, add an [`llm-rubric`](https://promptfoo.dev/docs/configuration/expected-outputs/model-graded/) assertion. It needs a grading model (an API key or a local model configured as the grader).
:::

## Adding a dataset

1. Create `eval/datasets/<name>.jsonl` with one test case per line, in the format above. Keep each file focused on one capability.
2. Use a variable that an existing prompt consumes and set `prompts` to that prompt's `id`, or add a new prompt to `promptfoo.yaml` with its own `id`.
3. Reference the file in `eval/promptfoo.yaml`:

   ```yaml
   tests:
     - file://datasets/code-review-samples.jsonl
     # ...
     - file://datasets/<name>.jsonl
   ```

4. Check the file parses: every line must be valid JSON.

   ```bash
   python3 -c 'import json,sys; [json.loads(l) for l in open(sys.argv[1])]; print("ok")' eval/datasets/<name>.jsonl
   ```

5. Run `make eval-local` (or `make eval`) and check the results before opening a pull request. Pull requests that touch `eval/**` also run the evaluation workflow automatically.

## Writing good test cases

- **Make `expected` specific.** Name the actual problem ("missing `response.ok` check") rather than a general quality ("could be better"), then pick keywords from it.
- **Choose keywords a correct answer can't avoid.** For an SQL injection case, `sql injection` or `parameteriz` (matches "parameterized" and "parameterised"). Avoid words that appear in the code itself: models often quote the code back.
- **One issue per case where possible.** Mixed cases make failures hard to interpret.
- **Keep inputs short.** Small snippets keep latency and cost down and make results easy to review.
- **Version datasets with the prompts they test.** When you change a prompt, review whether the dataset still exercises it, and refresh the [baseline](reports#baseline-comparison).

## Next steps

- [Providers](providers): choose which models run against these datasets
- [Reports](reports): read and compare results
- [Guide: Compare models on security review](../guides/compare-models)
