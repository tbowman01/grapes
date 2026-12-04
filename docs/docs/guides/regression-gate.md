---
sidebar_position: 2
---

# Catch a prompt regression with a baseline

**Use case:** someone on your team edits a prompt in a pull/merge request (rewording it, shortening it, adding a rule) and you want to know whether the change made results worse before it merges. A baseline is a saved results file from a run you were happy with; `make baseline-compare` fails when a new run's pass rate drops more than 10% below it.

**Time:** about 5 minutes. **Needs:** the same as [Your first evaluation](first-evaluation). This guide uses the no-model smoke test so you can rehearse the whole loop; the steps are the same for a real model.

## 1. Record a baseline

Run the smoke test and save its results as the baseline:

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
cp eval/output/latest.json eval/baselines/smoke-baseline.json
```

Check that the current run matches its own baseline:

```bash
make baseline-compare BASELINE=eval/baselines/smoke-baseline.json
```

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 GRAPES Baseline Comparison Report
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Summary:
  Current Score:  100.00%
  Baseline Score: 100.00%
  Difference:     0.00%
  Change:         0.00%

✅ Status: PASSED - No significant regressions detected
```

## 2. Make a "harmless" prompt edit

Open `eval/examples/smoke.yaml` and shorten the focus line, as someone tidying up the prompt might:

```diff
-      Focus on: security, correctness and maintainability.
+      Focus on: correctness and maintainability.
```

The prompt still reads fine, but it no longer asks for a security review, which test `smoke #2` checks.

## 3. Run again and compare

```bash
make eval-local EVAL_CONFIG=examples/smoke.yaml
make baseline-compare BASELINE=eval/baselines/smoke-baseline.json
```

The evaluation reports `✓ 2 passed (66.67%)` and `✗ 1 failed (33.33%)`, and the comparison fails:

```text
Summary:
  Current Score:  66.67%
  Baseline Score: 100.00%
  Difference:     -33.33%
  Change:         -33.33%

⚠️  Regressions Detected:
  - Overall Pass Rate: 66.67% (was 100.00%, change: -33.33%)

❌ Status: FAILED - Regressions detected above threshold
```

The comparison script exits with status 1 (`make` reports it as an error), so a CI job running it fails. The full comparison is saved to `eval/output/comparison.json`.

To see which test regressed, run `make report` and look for the `✗ FAIL` row (`smoke #2: the prompt asks for a security review`).

Put the prompt back and remove the practice baseline:

```bash
git checkout eval/examples/smoke.yaml
rm eval/baselines/smoke-baseline.json
```

## Using it for real

1. **Create a baseline from the model you ship with.** Run the main config on the default branch and commit the result:

   ```bash
   make eval-local
   cp eval/output/latest.json eval/baselines/baseline-$(date +%Y%m%d).json
   git add eval/baselines/baseline-$(date +%Y%m%d).json
   ```

2. **Compare on every prompt change.** After `make eval-local` on the branch:

   ```bash
   make baseline-compare BASELINE=eval/baselines/baseline-YYYYMMDD.json
   ```

3. **Refresh the baseline deliberately.** When a change is meant to alter results (a new model, new test cases), review the new report, then replace the baseline in the same pull request so reviewers see both.

### Things to know

- **Only the overall pass rate is compared.** A change that fixes one test and breaks another scores the same. Read the report when the number moves.
- **The threshold is relative.** "More than 10% lower" means relative to the baseline: from 80% you fail below 72%. With few tests, one failure is a large step (1 of 3 is 33%).
- **Model output varies between runs.** With a real model, two runs of the same prompt can differ by a test or two. Set `temperature: 0` on the provider for steadier comparisons, and treat a borderline failure as a prompt to read the report, not as proof.
- **CI runs the full evaluation only with a model server.** Without `OLLAMA_BASE_URL` set to a reachable Ollama server, CI runs the smoke test instead (see [Providers in CI](../evaluation/providers#providers-in-ci)), so a baseline comparison there would compare smoke results.
- **CI doesn't run the comparison yet.** The `AI Model Evaluation` workflow (GitHub) and `evaluate` job (GitLab) upload results but don't call `baseline-compare`. To gate merges, add a step after the evaluation that runs `node scripts/baseline-compare.mjs eval/output/latest.json eval/baselines/<your-baseline>.json`.

## Next steps

- [Reports: Baseline comparison](../evaluation/reports#baseline-comparison): how the score is computed
- [Compare models on security review](compare-models): choose which model your baseline should come from
