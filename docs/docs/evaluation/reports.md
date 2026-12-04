---
sidebar_position: 4
---

# Reports

An evaluation run writes its results to `eval/output/latest.json` (gitignored). Three scripts in `scripts/` turn those results into reports, and each has a `make` target.

The scripts read Promptfoo's results file directly. They also accept a simpler GRAPES format, used by `eval/baselines/baseline-example.json`: `{"provider": "...", "date": "YYYY-MM-DD", "results": [{"test": "...", "success": true, "score": 0.9, "latency": 1200, "cost": 0.001}]}`. Both are read by `scripts/lib/eval-results.mjs`.

| Command | Script | Reads | Writes |
|---------|--------|-------|--------|
| `make report` | `generate-report.mjs` | `eval/output/latest.json` | `eval/output/report.html` |
| `make baseline-compare` | `baseline-compare.mjs` | `latest.json` + a baseline (`BASELINE=...`) | `eval/output/comparison.json` |
| `make cost-report` | `cost-tracker.mjs` | every results file in `eval/output/` | `eval/output/cost-report.json` |

## HTML report

```bash
make report
open eval/output/report.html   # xdg-open on Linux
```

The report is a single self-contained HTML file showing:

- Overall pass rate, colored green (90% or more), amber (70–89%) or red (below 70%)
- Each test (its `description` from the dataset) with its pass/fail status
- Provider, score, latency and cost per test, where the results include them

For the full prompt and response of each test, use Promptfoo's own viewer: `cd eval && npx promptfoo@latest view`.

You can also run the script directly with other paths:

```bash
node scripts/generate-report.mjs <results.json> [output.html]
```

## Baseline comparison

A baseline is a saved results file that later runs are compared against, to catch regressions when you change prompts, datasets or models.

```bash
make baseline-compare
# or
node scripts/baseline-compare.mjs <current.json> <baseline.json> [comparison.json]
```

The comparison computes the **pass rate** (the percentage of tests with `success: true`) for both files:

- **Regression:** the current pass rate is more than **10% lower** than the baseline's, measured relative to the baseline. The script prints `FAILED` and exits with status 1, so it can gate CI.
- **Improvement:** more than 10% higher. Reported, never fails.
- Anything within 10% passes.

Small runs move in big steps: with 3 tests, one failure takes the pass rate from 100% to 66.7%, a 33% drop.

The full result is written to `comparison.json`.

:::note
Only the pass rate is compared. Latency and cost are not part of the
regression check; use the [cost report](#cost-report) to track spend.
:::

### Creating a baseline

```bash
make eval-local
cp eval/output/latest.json eval/baselines/baseline-$(date +%Y%m%d).json
make baseline-compare BASELINE=eval/baselines/baseline-$(date +%Y%m%d).json
```

Without `BASELINE`, `make baseline-compare` compares against `eval/baselines/baseline-example.json`, a hand-written sample. Refresh the baseline when you deliberately change prompts or models, so later comparisons measure against the new expected behavior. The [Catch a prompt regression](../guides/regression-gate) guide walks through the whole loop.

## Cost report

```bash
make cost-report
# or
node scripts/cost-tracker.mjs <results-dir> [output.json]
```

The cost tracker reads every results file in the directory (other JSON files, such as `comparison.json` and its own earlier `cost-report.json`, are skipped) and totals:

- Overall cost and number of tests
- Cost by provider (from each result row, so a multi-provider run is split correctly)
- Cost by day (from each run's timestamp)
- Average cost per test

It prints a warning when the average cost per test exceeds **$0.10**. For the hard per-test limit enforced during an evaluation, see [Providers](providers#cost-and-latency-limits).

Each evaluation overwrites `latest.json`, so `make cost-report` only sees the latest run. To track spend over time, copy each run into a history folder and point the tracker at it:

```bash
mkdir -p eval/output/history
cp eval/output/latest.json eval/output/history/run-$(date +%Y%m%d-%H%M).json
node scripts/cost-tracker.mjs eval/output/history
```

## Results in CI

The `AI Model Evaluation` workflow uploads `eval/output/` as the artifact `eval-results-<provider>`, kept for 30 days. On pull requests it also adds a job summary and posts a comment on the PR pointing to the artifact. On GitLab, the `evaluate` job keeps the same directory as a job artifact and comments on the merge request (see [Platforms](../platforms)).

Download the artifact and run `make report` against it locally to view the HTML report for a CI run.
