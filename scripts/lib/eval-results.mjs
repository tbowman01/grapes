/**
 * Shared loader for evaluation results, used by generate-report.mjs,
 * baseline-compare.mjs and cost-tracker.mjs.
 *
 * Accepts either:
 *   - a Promptfoo results file (`promptfoo eval -o results.json`), where the
 *     per-test rows live in `results.results[]`, or
 *   - the simple GRAPES format used by eval/baselines/baseline-example.json:
 *     `{ provider, date, results: [{ test, success, score, latency, cost }] }`.
 *
 * Both are normalized to the GRAPES format, with a computed `summary`.
 */

import fs from 'node:fs';

/**
 * Normalize parsed JSON into { provider, date, results, summary }.
 * Returns null when the data is not a results file (for example
 * comparison.json or cost-report.json written by the other scripts).
 */
export function normalizeResults(data) {
  if (!data || typeof data !== 'object') return null;

  // Promptfoo output file: { evalId, results: { version, timestamp, results: [...], stats }, config }
  if (data.results && !Array.isArray(data.results) && Array.isArray(data.results.results)) {
    const summaryV3 = data.results;
    const results = summaryV3.results.map((r, index) => ({
      test: r.testCase?.description || r.description || `Test ${(r.testIdx ?? index) + 1}`,
      prompt: r.prompt?.label || r.promptId,
      provider: r.provider?.label || r.provider?.id || 'unknown',
      success: r.success === true,
      score: typeof r.score === 'number' ? r.score : undefined,
      latency: typeof r.latencyMs === 'number' ? r.latencyMs : undefined,
      cost: typeof r.cost === 'number' ? r.cost : 0,
      error: r.error || undefined,
    }));
    const providers = [...new Set(results.map((r) => r.provider))];
    return {
      provider: providers.length === 1 ? providers[0] : providers.join(', ') || 'unknown',
      date: dateOnly(summaryV3.timestamp),
      results,
      summary: summarize(results),
    };
  }

  // GRAPES format: { provider, date, results: [...] }
  if (Array.isArray(data.results)) {
    const provider = data.provider || 'unknown';
    const results = data.results.map((r, index) => ({
      ...r,
      test: r.test || `Test ${index + 1}`,
      provider: r.provider || provider,
      success: r.success === true,
      cost: typeof r.cost === 'number' ? r.cost : 0,
    }));
    return {
      provider,
      date: dateOnly(data.date),
      results,
      summary: summarize(results),
    };
  }

  return null;
}

/**
 * Read and normalize a results file. Exits with an error message when the
 * file is missing, is not JSON, or is not a results file.
 */
export function loadResultsFile(filePath) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.error(`Error loading ${filePath}:`, error.message);
    process.exit(1);
  }
  const normalized = normalizeResults(data);
  if (!normalized) {
    console.error(`Error: ${filePath} is not an evaluation results file`);
    process.exit(1);
  }
  return normalized;
}

function summarize(results) {
  const totalTests = results.length;
  const passed = results.filter((r) => r.success).length;
  const latencies = results.map((r) => r.latency).filter((v) => typeof v === 'number');
  return {
    totalTests,
    passed,
    failed: totalTests - passed,
    passRate: totalTests > 0 ? (passed / totalTests) * 100 : 0,
    averageLatency: latencies.length
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : undefined,
    totalCost: results.reduce((sum, r) => sum + (r.cost || 0), 0),
  };
}

function dateOnly(value) {
  const d = value ? new Date(value) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}
