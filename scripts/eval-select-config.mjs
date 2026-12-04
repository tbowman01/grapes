#!/usr/bin/env node
/**
 * Pick the Promptfoo config for a CI evaluation run.
 *
 * eval/promptfoo.yaml needs a model. CI runners have no Ollama server unless
 * one is provided (OLLAMA_BASE_URL, or a service on localhost:11434), and
 * without one every test errors after slow retries. So:
 *
 *   - Ollama answers at OLLAMA_BASE_URL (default http://localhost:11434)
 *       -> promptfoo.yaml            (the real evaluation)
 *   - it doesn't
 *       -> examples/smoke.yaml       (echo provider: checks the pipeline in seconds)
 *
 * Prints the config path (relative to eval/) on stdout and the reason on
 * stderr. Always exits 0.
 *
 * Usage: node scripts/eval-select-config.mjs
 */

const FULL = 'promptfoo.yaml';
const SMOKE = 'examples/smoke.yaml';
const base = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');

async function ollamaReachable(url) {
  try {
    const res = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}

if (await ollamaReachable(base)) {
  console.error(`Ollama is reachable at ${base}: running the full evaluation (${FULL}).`);
  console.log(FULL);
} else {
  console.error(
    `No Ollama server at ${base}: running the smoke test (${SMOKE}) instead. ` +
      'Set OLLAMA_BASE_URL to a reachable Ollama server to run the full evaluation.',
  );
  console.log(SMOKE);
}
