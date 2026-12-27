#!/usr/bin/env node
/**
 * run-harness.js — execution harness coordinator for spar-exocortex
 *
 * Given a baseline implementation, a challenger implementation, an attacker
 * input, and a set of standard + edge test cases, runs all candidates across
 * all cases via the appropriate adapter and emits an array of
 * execution-result-schema.json envelopes.
 *
 * Usage:
 *   node run-harness.js --language <js|ts|python> \
 *                       --baseline <impl-file> \
 *                       --challenger <impl-file> \
 *                       --cases <cases.json> \
 *                       [--timeout-ms N]
 *
 * cases.json shape:
 *   [{ "name": "case-id", "input": <any>, "expected": <any>, "kind": "standard"|"attacker"|"edge" }]
 *
 * Output: JSON array of per-case results (one per candidate × case).
 * The adapter is selected from --language:
 *   js, ts → node-adapter.js
 *   python → python-adapter.py (run by the first of python3, python, py -3
 *            that reports 3.11 or later)
 *
 * Candidates run with the caller's privileges. This is not a sandbox.
 *
 * Refs #216
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ADAPTERS_DIR = path.join(__dirname, 'adapters');

function parseArgs(argv) {
  const args = { language: null, baseline: null, challenger: null, cases: null, timeoutMs: 5000 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--language') args.language = argv[++i];
    else if (a === '--baseline') args.baseline = argv[++i];
    else if (a === '--challenger') args.challenger = argv[++i];
    else if (a === '--cases') args.cases = argv[++i];
    else if (a === '--timeout-ms') args.timeoutMs = parseInt(argv[++i], 10) || 5000;
  }
  return args;
}

const PYTHON_COMMANDS = [['python3'], ['python'], ['py', '-3']];
const PYTHON_MIN_MINOR = 11;

/**
 * First Python command that reports 3.11 or later, or null. Windows installs
 * often provide `python` or `py` and no usable `python3`.
 */
function resolvePython(probe = spawnSync) {
  for (const [cmd, ...pre] of PYTHON_COMMANDS) {
    const r = probe(cmd, [...pre, '--version'], { encoding: 'utf8', timeout: 5000 });
    const m = /Python 3\.(\d+)/.exec(`${r.stdout || ''}${r.stderr || ''}`);
    if (r.status === 0 && m && Number(m[1]) >= PYTHON_MIN_MINOR) return { cmd, pre };
  }
  return null;
}

function adapterCommand(language) {
  if (language === 'js' || language === 'ts') {
    return { cmd: 'node', pre: [], script: path.join(ADAPTERS_DIR, 'node-adapter.js') };
  }
  if (language === 'python') {
    const python = resolvePython();
    return { ...python, script: path.join(ADAPTERS_DIR, 'python-adapter.py') };
  }
  return null;
}

function runOne(adapter, language, candidateName, candidateFile, caseFile, caseName, timeoutMs) {
  // nosemgrep: detect-child-process -- adapter.cmd is `node` or a name from PYTHON_COMMANDS (see adapterCommand), and the arguments are an array passed with no shell
  const r = spawnSync(adapter.cmd, [
    ...adapter.pre,
    adapter.script,
    ...(language === 'ts' ? ['--language', 'ts'] : []),
    '--case', caseFile,
    '--candidate', candidateFile,
    '--candidate-name', candidateName,
    '--case-name', caseName,
    '--timeout-ms', String(timeoutMs)
  ], { encoding: 'utf8', timeout: timeoutMs + 2000 });

  // The adapters' own limits do not cover every hang (a looping solve() in the
  // Node adapter, any Python candidate on Windows), so the kill is a timeout.
  if (r.error && r.error.code === 'ETIMEDOUT') {
    return { candidate: candidateName, case: caseName, outcome: 'timeout', errorMessage: `timed out: no result within ${timeoutMs}ms, killed by the harness` };
  }
  if (r.error) {
    return { candidate: candidateName, case: caseName, outcome: 'error', errorMessage: `adapter spawn failed: ${r.error.message}` };
  }
  try {
    return JSON.parse(r.stdout);
  } catch (e) {
    return { candidate: candidateName, case: caseName, outcome: 'error', errorMessage: `adapter output not JSON: ${r.stdout.slice(0, 200)}` };
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.language || !args.baseline || !args.cases) {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Missing required args: --language, --baseline, --cases (and optionally --challenger)' }));
    process.exit(2);
  }

  const adapter = adapterCommand(args.language);
  if (!adapter) {
    process.stdout.write(JSON.stringify({ ok: false, error: `Unsupported language "${args.language}". Supported: js, ts, python.` }));
    process.exit(2);
  }
  if (!adapter.cmd) {
    process.stdout.write(JSON.stringify({ ok: false, error: 'No Python 3.11 or later found (tried python3, python, py -3).' }));
    process.exit(2);
  }
  if (!fs.existsSync(adapter.script)) {
    process.stdout.write(JSON.stringify({ ok: false, error: `Adapter script not found: ${adapter.script}` }));
    process.exit(2);
  }

  const cases = JSON.parse(fs.readFileSync(args.cases, 'utf8'));
  const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'spar-harness-'));
  const results = [];

  try {
    for (const tc of cases) {
      const caseFile = path.join(tmpDir, `case-${tc.name.replace(/[^a-z0-9]/gi, '_')}.json`);
      fs.writeFileSync(caseFile, JSON.stringify(tc));
      results.push(runOne(adapter, args.language, 'baseline', args.baseline, caseFile, tc.name, args.timeoutMs));
      if (args.challenger) {
        results.push(runOne(adapter, args.language, 'challenger', args.challenger, caseFile, tc.name, args.timeoutMs));
      }
    }
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_e) {}
  }

  process.stdout.write(JSON.stringify(results, null, 2));
}

if (require.main === module) main();

module.exports = { resolvePython };
