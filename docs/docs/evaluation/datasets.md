---
sidebar_position: 2
---

# Datasets

Evaluation datasets live in `eval/datasets/` as [JSONL](https://jsonlines.org/) files: one JSON object per line, one test case per object.

## Included datasets

| File | Cases | Prompt variable | Covers |
|------|-------|-----------------|--------|
| `code-review-samples.jsonl` | 10 | `code` | Code quality, runtime errors, edge cases, memory leaks, closure bugs |
| `technical-qa-samples.jsonl` | 10 | `question` | CI/CD, Docker vs Kubernetes, REST, webhooks, JWT, SQL vs NoSQL, CAP theorem |
| `security-review-samples.jsonl` | 10 | `code` | SQL injection, XSS, hardcoded secrets, path traversal, CORS, open redirects |
| `performance-review-samples.jsonl` | 10 | `code` | Algorithmic complexity, sequential `await`, DOM thrashing, polling, regex, bundle size |

:::note
`eval/promptfoo.yaml` currently references only `code-review-samples.jsonl` and
`technical-qa-samples.jsonl`. The security and performance datasets are present
but are not evaluated until you add them to the `datasets:` list (see below).
:::

## Record format

Each record supplies the variable its prompt expects plus an `expected` answer that describes what a good response contains.

**Code-based datasets** (code review, security, performance) use `code`:

```json
{"code": "app.get('/user/:id', (req, res) => { db.query(`SELECT * FROM users WHERE id = ${req.params.id}`, ...) })", "expected": "Critical: SQL injection vulnerability via template literal interpolation. Use parameterized queries..."}
```

**Question datasets** use `question`:

```json
{"question": "What is CI/CD?", "expected": "CI/CD stands for Continuous Integration and Continuous Deployment/Delivery..."}
```

The variable name must match a placeholder in a prompt in `promptfoo.yaml`: `{{code}}` for the code review prompt, `{{question}}` for technical Q&A, and `{{text}}` for the documentation summarizer.

## Adding a dataset

1. Create `eval/datasets/<name>.jsonl` with one record per line. Keep each file focused on one capability.
2. Use a variable that an existing prompt consumes, or add a new prompt in `promptfoo.yaml` that uses your variable.
3. Reference the file in `eval/promptfoo.yaml`:

   ```yaml
   datasets:
     - ./datasets/code-review-samples.jsonl
     - ./datasets/technical-qa-samples.jsonl
     - ./datasets/<name>.jsonl
   ```

4. Run `make eval-local` and check the results before opening a pull request. Pull requests that touch `eval/**` also run the evaluation workflow automatically.

## Writing good test cases

- **Make `expected` specific.** Name the actual problem ("missing `response.ok` check") rather than a general quality ("could be better").
- **One issue per case where possible.** Mixed cases make failures hard to interpret.
- **Keep inputs short.** Small snippets keep latency and cost down and make results easy to review.
- **Version datasets with the prompts they test.** When you change a prompt, review whether the dataset still exercises it, and refresh the [baseline](reports#baseline-comparison).

## Next steps

- [Providers](providers): choose which models run against these datasets
- [Reports](reports): read and compare results
