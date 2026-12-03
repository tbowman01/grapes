---
sidebar_position: 1
---

# Your first evaluation (no model needed)

**Use case:** you've just cloned GRAPES and want to see the evaluation pipeline work end to end (run tests, read results, build a report) before you install a model or pay for an API key. The same run is a cheap way to check a CI runner or a freshly built container image.

**Time:** about 2 minutes. **Needs:** Node.js 26+ (or Docker with the automation-runner image).

## How it works

`eval/examples/smoke.yaml` runs three tests against Promptfoo's built-in `echo` provider. `echo` returns the rendered prompt as its "answer", so each test checks the prompt itself: that the code under review reached it, that it asks for a security review, and that it asks how to fix each finding. Nothing calls a model and nothing leaves your machine except the one-time `npx` download of Promptfoo.

```yaml
prompts:
  - id: security-review
    raw: |
      You are an expert code reviewer.
      Focus on: security, correctness and maintainability.
      Name each vulnerability you find and explain how to fix it.

      Code: {{code}}

providers:
  - id: echo

tests:
  - description: 'smoke #2: the prompt asks for a security review'
    vars:
      code: "res.setHeader('Access-Control-Allow-Origin', '*');"
    assert:
      - type: icontains
        value: 'security'
  # ...two more tests
```

## 1. Run the smoke test

From the repository root:

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
```

Or in the container image instead of `npx`:

```bash
make eval EVAL_CONFIG=examples/smoke.yaml
```

Promptfoo prints a table with each test's input and output, then a summary:

```text
Results:
  ✓ 3 passed (100%)
  0 failed (0%)
  0 errors (0%)
Duration: 0s (concurrency: 4)

Writing output to output/latest.json
```

The results are now in `eval/output/latest.json`.

## 2. Build the HTML report

```bash
make report
```

```text
Loading results from: eval/output/latest.json
✅ Report generated successfully: eval/output/report.html
```

Open `eval/output/report.html` in a browser (`open` on macOS, `xdg-open` on Linux). It shows 3 total tests, 3 passed, a 100% pass rate, and one row per test with its description and provider, `Echo (no model)`.

For the full prompt and output of every test, open Promptfoo's own viewer:

```bash
cd eval && npx promptfoo@latest view
```

## 3. See a failure

Make one test fail so you know what a failure looks like. Open `eval/examples/smoke.yaml` and change the `icontains` value of `smoke #1` to something that isn't in the prompt, such as `'process.exit'`, then run the smoke test and report again:

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
make report
```

Promptfoo reports the failure:

```text
Results:
  ✓ 2 passed (66.67%)
  ✗ 1 failed (33.33%)
  0 errors (0%)
```

It exits with status 100, so `make` prints an error. That is deliberate: in CI, a failing test fails the job. The results file is still written, and the report shows a 66.7% pass rate with `smoke #1` marked `✗ FAIL`.

Undo the change when you're done:

```bash
git checkout eval/examples/smoke.yaml
```

## 4. Point it at a real model

The main config, `eval/promptfoo.yaml`, runs the 40 test cases in `eval/datasets/` against a local Llama 3.1 8B model:

```bash
ollama pull llama3.1:8b
make eval-local
make report
```

The report steps are identical; only the config changes. Expect this run to take minutes rather than seconds on a laptop CPU.

## What you've checked

- Promptfoo installs and runs (`npx`), or the container image works (`make eval`)
- The results file lands where the report scripts look for it
- `make report` turns results into an HTML report
- A failing test fails the command, which is what lets CI gate on it

## Next steps

- [Catch a prompt regression](regression-gate): save this run as a baseline and fail a PR when a prompt change lowers the pass rate
- [Compare models on security review](compare-models): run the security dataset against two local models
- [Datasets](../evaluation/datasets): write your own test cases
