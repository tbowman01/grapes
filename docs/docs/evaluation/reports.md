---
sidebar_position: 4
---

# Reports

An evaluation run writes its results to `eval/output/` (gitignored). Three scripts in `scripts/` turn those results into reports, and each has a `make` target.

| Command | Script | Reads | Writes |
|---------|--------|-------|--------|
| `make report` | `generate-report.mjs` | `eval/output/latest.json` | `eval/output/report.html` |
| `make baseline-compare` | `baseline-compare.mjs` | `latest.json` + a baseline | `eval/output/comparison.json` |
| `make cost-report` | `cost-tracker.mjs` | every `*.json` in `eval/output/` | `eval/output/cost-report.json` |

## HTML report

```bash
make report
open eval/output/report.html   # xdg-open on Linux
```

The report is a single self-contained HTML file showing:

- Overall pass rate, colored green (90% or more), amber (70–89%) or red (below 70%)
- Each test with its pass/fail status
- Score, latency and cost per test, where the results include them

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

The full result is written to `comparison.json`.

:::note
Only the pass rate is compared. Latency and cost are not part of the
regression check; use the [cost report](#cost-report) to track spend.
:::

### Creating a baseline

```bash
make eval-local
cp eval/output/latest.json eval/baselines/baseline-$(date +%Y%m%d).json
```

`make baseline-compare` compares against `eval/baselines/baseline-example.json`. To use your own baseline, either replace that file or call the script directly with your file's path. Refresh the baseline when you deliberately change prompts or models, so later comparisons measure against the new expected behavior.

## Cost report

```bash
make cost-report
# or
node scripts/cost-tracker.mjs <results-dir> [output.json]
```

The cost tracker reads every JSON results file in the directory and totals:

- Overall cost and number of tests
- Cost by provider
- Cost by day
- Average cost per test

It prints a warning when the average cost per test exceeds **$0.10**. For the hard per-test limit enforced during an evaluation, see [Providers](providers#cost-and-latency-limits).

## Results in CI

The `AI Model Evaluation` workflow uploads `eval/output/` as the artifact `eval-results-<provider>`, kept for 30 days. On pull requests it also adds a job summary and posts a comment on the PR pointing to the artifact. On GitLab, the `evaluate` job keeps the same directory as a job artifact and comments on the merge request (see [Platforms](../platforms)).

Download the artifact and run `make report` against it locally to view the HTML report for a CI run.
