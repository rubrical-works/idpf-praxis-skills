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
 *                       --cases <cases.json> \
 *                       [--challenger <impl-file>] \
 *                       [--timeout-ms N]
 *
 * --timeout-ms is the limit for one candidate on one case (default 5000 ms).
 * What a candidate prints goes to the adapter's stderr and does not change its
 * outcome, up to 256 MB per case.
 *
 * cases.json shape:
 *   [{ "name": "case-id", "input": <any>, "expected": <any>, "kind": "standard"|"attacker"|"edge" }]
 *
 * Output: JSON array of per-case results (one per candidate × case).
 * A run that cannot start or finish instead prints
 * {"ok": false, "error": "<message>"} on stdout and exits with status 2.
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
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ADAPTERS_DIR = path.join(__dirname, 'adapters');
// Largest delay a Node timer takes; far larger values make spawnSync throw.
const MAX_TIMEOUT_MS = 2147483647;
// Output captured from one adapter run, a candidate's own printing included.
const MAX_OUTPUT_BYTES = 256 * 1024 * 1024;

const FLAGS = new Map([
  ['--language', 'language'],
  ['--baseline', 'baseline'],
  ['--challenger', 'challenger'],
  ['--cases', 'cases'],
  ['--timeout-ms', 'timeoutMs']
]);

/** Parsed arguments, or `{ error }` for the first one the harness cannot use. */
function parseArgs(argv) {
  const args = { language: null, baseline: null, challenger: null, cases: null, timeoutMs: 5000 };
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (!FLAGS.has(flag)) return { error: `Unknown argument "${flag}".` };
    if (!value || value.startsWith('--')) return { error: `${flag} needs a value.` };
    args[FLAGS.get(flag)] = value;
  }
  const timeout = String(args.timeoutMs);
  if (!/^\d+$/.test(timeout) || Number(timeout) < 1 || Number(timeout) > MAX_TIMEOUT_MS) {
    return { error: `--timeout-ms must be a positive integer no greater than ${MAX_TIMEOUT_MS}, got "${timeout}".` };
  }
  args.timeoutMs = Number(timeout);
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

/**
 * How to run the adapter for `language`: `{ cmd, pre, script }`, or null for an
 * unsupported language. There is no `cmd` when no usable Python is found.
 */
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

/** Both ends of a long text: Node names its error early, Python last. */
function shorten(text) {
  const t = text.trim();
  return t.length <= 600 ? t : `${t.slice(0, 300)} ... ${t.slice(-300)}`;
}

/**
 * Run one candidate on one case in its own adapter process. Returns what the
 * adapter printed, or a `timeout` or `error` result when the harness has to
 * kill it, cannot start it or cannot parse its output.
 */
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
  ], { encoding: 'utf8', timeout: timeoutMs + 2000, maxBuffer: MAX_OUTPUT_BYTES });

  // The adapters' own limits do not cover every hang (a looping solve() in the
  // Node adapter, any Python candidate on Windows), so the kill is a timeout.
  if (r.error && r.error.code === 'ETIMEDOUT') {
    return { candidate: candidateName, case: caseName, outcome: 'timeout', errorMessage: `timed out: no result within ${timeoutMs}ms, killed by the harness` };
  }
  if (r.error && r.error.code === 'ENOBUFS') {
    return { candidate: candidateName, case: caseName, outcome: 'error', errorMessage: `candidate output exceeded ${MAX_OUTPUT_BYTES} bytes, killed by the harness` };
  }
  if (r.error) {
    return { candidate: candidateName, case: caseName, outcome: 'error', errorMessage: `adapter spawn failed: ${r.error.message}` };
  }
  try {
    return JSON.parse(r.stdout);
  } catch (e) {
    return {
      candidate: candidateName,
      case: caseName,
      outcome: 'error',
      errorMessage: `adapter output not JSON (exit status ${r.status}, signal ${r.signal}): stdout: ${r.stdout.slice(0, 200)}; stderr: ${shorten(r.stderr)}`
    };
  }
}

/** Report a run that cannot start or finish, and exit 2. */
function fail(error) {
  process.stdout.write(JSON.stringify({ ok: false, error }));
  process.exit(2);
}

/** The parsed cases array; exits 2 when the file cannot be run. */
function readCases(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    fail(`Cannot read cases file "${file}": ${e.message}`);
  }
  let cases;
  try {
    cases = JSON.parse(text);
  } catch (e) {
    fail(`Cases file "${file}" is not valid JSON: ${e.message}`);
  }
  if (!Array.isArray(cases)) fail(`Cases file "${file}" must hold a JSON array of cases.`);
  const unnamed = cases.findIndex((tc) => typeof tc?.name !== 'string');
  if (unnamed !== -1) fail(`Cases file "${file}": case ${unnamed} has no string "name".`);
  return cases;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.error) fail(args.error);
  if (!args.language || !args.baseline || !args.cases) {
    fail('Missing required args: --language, --baseline, --cases (and optionally --challenger)');
  }

  const adapter = adapterCommand(args.language);
  if (!adapter) fail(`Unsupported language "${args.language}". Supported: js, ts, python.`);
  if (!adapter.cmd) fail('No Python 3.11 or later found (tried python3, python, py -3).');
  if (!fs.existsSync(adapter.script)) fail(`Adapter script not found: ${adapter.script}`);

  const cases = readCases(args.cases);
  let tmpDir;
  try {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spar-harness-'));
  } catch (e) {
    fail(`Cannot create a temp directory: ${e.message}`);
  }
  const results = [];
  let stopped = null;

  try {
    for (const tc of cases) {
      const caseFile = path.join(tmpDir, `case-${tc.name.replace(/[^a-z0-9]/gi, '_')}.json`);
      fs.writeFileSync(caseFile, JSON.stringify(tc));
      results.push(runOne(adapter, args.language, 'baseline', args.baseline, caseFile, tc.name, args.timeoutMs));
      if (args.challenger) {
        results.push(runOne(adapter, args.language, 'challenger', args.challenger, caseFile, tc.name, args.timeoutMs));
      }
    }
  } catch (e) {
    stopped = e;
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch (e) {
      process.stderr.write(`Warning: could not remove temp directory ${tmpDir}: ${e.message}\n`);
    }
  }
  // Reported after the cleanup: process.exit inside the try would skip it.
  if (stopped) fail(`Run stopped before all cases ran: ${stopped.message}`);

  process.stdout.write(JSON.stringify(results, null, 2));
}

if (require.main === module) main();

module.exports = { resolvePython };
