// Tests for scripts/lib/eval-results.mjs. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeResults } from './eval-results.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');

// Trimmed Promptfoo results file (`promptfoo eval -o latest.json`, output version 3)
const promptfooOutput = {
  evalId: 'eval-abc-2026-12-03T00:00:00',
  results: {
    version: 3,
    timestamp: '2026-12-03T10:30:00.000Z',
    results: [
      {
        promptIdx: 0,
        testIdx: 0,
        testCase: { description: 'security-review #1: <div>{userInput}</div>' },
        promptId: 'code-review',
        prompt: { label: 'Code Review Assistant' },
        provider: { id: 'ollama:chat:llama3.1:8b', label: 'Ollama Llama 3.1 8B' },
        success: true,
        score: 1,
        latencyMs: 1200,
        cost: 0,
      },
      {
        promptIdx: 0,
        testIdx: 1,
        testCase: {},
        promptId: 'code-review',
        provider: { id: 'echo' },
        success: false,
        score: 0.5,
        latencyMs: 800,
        error: 'Expected output to contain one of "sql injection"',
      },
    ],
    stats: { successes: 1, failures: 1, errors: 0 },
  },
  config: {},
  shareableUrl: null,
};

test('normalizes a Promptfoo results file', () => {
  const n = normalizeResults(promptfooOutput);
  assert.equal(n.date, '2026-12-03');
  assert.equal(n.provider, 'Ollama Llama 3.1 8B, echo');
  assert.equal(n.results.length, 2);
  assert.deepEqual(
    { test: n.results[0].test, provider: n.results[0].provider, success: n.results[0].success, latency: n.results[0].latency },
    { test: 'security-review #1: <div>{userInput}</div>', provider: 'Ollama Llama 3.1 8B', success: true, latency: 1200 },
  );
  assert.equal(n.results[1].test, 'Test 2');
  assert.equal(n.results[1].provider, 'echo');
  assert.equal(n.results[1].cost, 0);
  assert.deepEqual(n.summary, {
    totalTests: 2,
    passed: 1,
    failed: 1,
    passRate: 50,
    averageLatency: 1000,
    totalCost: 0,
  });
});

test('normalizes the GRAPES baseline format', () => {
  const baseline = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'eval/baselines/baseline-example.json'), 'utf8'),
  );
  const n = normalizeResults(baseline);
  assert.equal(n.provider, 'ollama:llama3.1:8b');
  assert.equal(n.date, '2025-11-12');
  assert.equal(n.summary.totalTests, 4);
  assert.equal(n.summary.passRate, 100);
  assert.equal(n.results[0].provider, 'ollama:llama3.1:8b');
});

test('returns null for files that are not results', () => {
  assert.equal(normalizeResults({ passed: true, regressions: [], summary: {} }), null); // comparison.json
  assert.equal(normalizeResults({ generatedAt: 'x', totalCost: 0, byProvider: {} }), null); // cost-report.json
  assert.equal(normalizeResults(null), null);
  assert.equal(normalizeResults([]), null);
});

test('empty results give a zero pass rate', () => {
  const n = normalizeResults({ results: [] });
  assert.equal(n.summary.totalTests, 0);
  assert.equal(n.summary.passRate, 0);
});
