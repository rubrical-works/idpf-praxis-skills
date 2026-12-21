#!/usr/bin/env node
/**
 * JSON Schema Validator
 * Validates JSON files against their $schema references using Ajv.
 *
 * Usage:
 *   node validate.js <file.json>          Validate a single file
 *   node validate.js --all                Scan project for all schema-referenced JSON
 *   node validate.js --dir <path>         Scan a specific directory
 *   node validate.js --inline <file.json> Scoped fallback: parse-only + top-level type
 *                                          check (no ajv required). For hosts without
 *                                          ajv installed. Does NOT do schema validation.
 *
 * Output: JSON to stdout
 *   { "ok": true/false, "mode": "schema"|"inline", "formatsChecked": true/false, "results": [...], "summary": { "total", "passed", "failed", "skipped", "unchecked" } }
 *   formatsChecked is false (and the result status is UNCHECKED, ok false) when a schema
 *   uses `format` but ajv-formats is not installed, since Ajv then ignores `format`.
 *
 * Preflight: in default mode, exits non-zero with a Pattern 4 diagnostic
 * (deliverable / fallback / install path) when ajv is unavailable.
 */

'use strict';

const fs = require('fs');
const path = require('path');

// --- Argument parsing (must run before ajv check so --inline can opt out of ajv requirement) ---

const args = process.argv.slice(2);
let mode = 'single';
let target = null;
let inlineMode = false;

const schemaOverrides = new Map();

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--all') {
    mode = 'all';
  } else if (args[i] === '--inline') {
    inlineMode = true;
  } else if (args[i] === '--dir') {
    mode = 'dir';
    target = args[++i];
    if (!target) {
      console.log(JSON.stringify({ ok: false, error: '--dir requires a path argument' }));
      process.exit(1);
    }
  } else if (args[i] === '--schema-override') {
    // Format: file=schemaPath
    const mapping = args[++i];
    if (mapping) {
      const eqIdx = mapping.indexOf('=');
      if (eqIdx > 0) {
        const file = path.resolve(mapping.slice(0, eqIdx));
        const schema = path.resolve(mapping.slice(eqIdx + 1));
        schemaOverrides.set(file, schema);
      }
    }
  } else if (!args[i].startsWith('-')) {
    mode = 'single';
    target = args[i];
  }
}

if (mode === 'single' && !target) {
  console.log(JSON.stringify({ ok: false, error: 'No file specified. Use <file.json>, --all, or --dir <path>' }));
  process.exit(1);
}

// --- Ajv preflight (Pattern 4: deliverable -> fallback -> install) ---
// In normal mode, ajv is required for JSON Schema validation. In --inline mode,
// ajv is not needed because we do parse-only structural checks instead.

let Ajv = null;
let addFormats = null; // ajv-formats is optional; without it Ajv ignores `format`.
if (!inlineMode) {
  try {
    Ajv = require('ajv');
  } catch {
    console.log(JSON.stringify({
      ok: false,
      mode: 'preflight-failure',
      deliverable: 'Validate JSON files against JSON Schema using ajv (Draft 7 / 2020-12, $ref resolution, format validators).',
      fallback: 'Re-invoke with --inline for parse-only structural checks (valid JSON syntax + top-level type matches $schema-declared type if trivially derivable). The fallback does NOT perform schema validation.',
      installPath: 'Or install Node 24+ and run: npm install ajv'
    }, null, 2));
    process.exit(1);
  }
  try {
    const mod = require('ajv-formats');
    addFormats = mod.default || mod;
  } catch {
    addFormats = null;
  }
}

// --- File discovery ---

const EXCLUDE_DIRS = new Set(['node_modules', '.git', '.vite', 'out', 'dist', '.min-mirror']);
const EXCLUDE_FILES = new Set(['package-lock.json', 'tsconfig.json']);

function parseGitignore(gitignorePath) {
  try {
    const content = fs.readFileSync(gitignorePath, 'utf8');
    return content.split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'))
      .map(line => line.replace(/\/$/, ''));
  } catch {
    return [];
  }
}

function isGitignored(filePath, rootDir, patterns) {
  if (patterns.length === 0) return false;
  const relative = path.relative(rootDir, filePath).replace(/\\/g, '/');
  const segments = relative.split('/');
  for (const pattern of patterns) {
    for (const segment of segments) {
      if (segment === pattern) return true;
    }
  }
  return false;
}

function findJsonFiles(dir, rootDir, gitignorePatterns) {
  if (!rootDir) rootDir = dir;
  if (!gitignorePatterns) {
    gitignorePatterns = parseGitignore(path.join(rootDir, '.gitignore'));
  }
  const results = [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (EXCLUDE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (isGitignored(fullPath, rootDir, gitignorePatterns)) continue;
    if (entry.isDirectory()) {
      results.push(...findJsonFiles(fullPath, rootDir, gitignorePatterns));
    } else if (entry.isFile() && entry.name.endsWith('.json') && !EXCLUDE_FILES.has(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function discoverFiles() {
  if (mode === 'single') {
    const resolved = path.resolve(target);
    if (!fs.existsSync(resolved)) {
      console.log(JSON.stringify({ ok: false, error: `File not found: ${target}` }));
      process.exit(1);
    }
    return [resolved];
  }
  const scanDir = mode === 'all' ? process.cwd() : path.resolve(target);
  if (!fs.existsSync(scanDir)) {
    console.log(JSON.stringify({ ok: false, error: `Directory not found: ${target}` }));
    process.exit(1);
  }
  return findJsonFiles(scanDir);
}

// --- Schema resolution ---

// Reads and parses a JSON file, tolerating a leading UTF-8 BOM (common from Windows editors).
function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

// Returns { ref } (ref is null when the file declares no $schema) or { error }
// when the file cannot be read or parsed, or declares a $schema that is not a string.
function getSchemaRef(filePath) {
  let content;
  try {
    content = readJson(filePath);
  } catch (err) {
    return { error: `Parse failed: ${err.message}` };
  }
  const declared = content === null || typeof content !== 'object' ? undefined : content.$schema;
  if (declared === undefined || declared === null || declared === '') return { ref: null };
  if (typeof declared !== 'string') {
    return { error: `$schema must be a string, found ${Array.isArray(declared) ? 'array' : typeof declared}`, keyword: '$schema' };
  }
  return { ref: declared };
}

function resolveSchema(schemaRef, fileDir) {
  if (!schemaRef) return null;

  // URL — not supported locally
  if (schemaRef.startsWith('http://') || schemaRef.startsWith('https://')) {
    return { type: 'url', ref: schemaRef, resolved: null };
  }

  // Relative or absolute path
  const resolved = path.isAbsolute(schemaRef)
    ? schemaRef
    : path.resolve(fileDir, schemaRef);

  if (fs.existsSync(resolved)) {
    return { type: 'file', ref: schemaRef, resolved };
  }

  return { type: 'missing', ref: schemaRef, resolved };
}

// --- Validation ---

// Keywords whose value is a map of NAMES to subschemas: the keys of that map are
// user-chosen names (so a property may be called "default"), not keywords.
const SCHEMA_MAP_KEYWORDS = new Set(['properties', 'patternProperties', 'definitions', '$defs', 'dependentSchemas', 'dependencies']);

// True when the schema uses a `format` constraint (a string-valued `format` key
// outside instance-data keywords such as enum/const/default/examples).
// `isNameMap` is true when `node` is a SCHEMA_MAP_KEYWORDS value.
function schemaUsesFormat(node, isNameMap = false) {
  if (Array.isArray(node)) return node.some((item) => schemaUsesFormat(item));
  if (node === null || typeof node !== 'object') return false;
  for (const [key, value] of Object.entries(node)) {
    if (isNameMap) {
      if (schemaUsesFormat(value)) return true;
      continue;
    }
    if (key === 'format' && typeof value === 'string') return true;
    if (key === 'enum' || key === 'const' || key === 'default' || key === 'examples') continue;
    if (schemaUsesFormat(value, SCHEMA_MAP_KEYWORDS.has(key))) return true;
  }
  return false;
}

function validateFile(filePath, schemaPath) {
  try {
    const data = readJson(filePath);
    const schema = readJson(schemaPath);
    // Remove meta-schema reference to avoid Ajv draft resolution issues
    delete schema.$schema;

    const usesFormat = schemaUsesFormat(schema);
    const ajv = new Ajv({ allErrors: true, strict: false });
    if (addFormats) addFormats(ajv);
    const validate = ajv.compile(schema);
    const valid = validate(data);

    // The schema uses `format` but ajv-formats is not registered: Ajv ignored the
    // constraint, so a PASS would be unverified. Report it instead of a plain PASS
    // (a real failure from other keywords stays FAIL).
    if (valid && usesFormat && !addFormats) {
      return {
        file: filePath,
        schema: schemaPath,
        status: 'UNCHECKED',
        mode: 'schema',
        formatsChecked: false,
        errors: [{
          path: '/',
          message: 'Schema uses "format" but ajv-formats is not installed, so format constraints were not checked. Run: npm install ajv-formats',
          keyword: 'format',
          params: {}
        }]
      };
    }

    const result = {
      file: filePath,
      schema: schemaPath,
      status: valid ? 'PASS' : 'FAIL',
      mode: 'schema',
      errors: valid ? [] : validate.errors.map(e => ({
        path: e.instancePath || '/',
        message: e.message,
        keyword: e.keyword,
        params: e.params
      }))
    };
    if (usesFormat) result.formatsChecked = Boolean(addFormats);
    return result;
  } catch (err) {
    return {
      file: filePath,
      schema: schemaPath,
      status: 'ERROR',
      mode: 'schema',
      errors: [{ path: '/', message: err.message, keyword: 'parse', params: {} }]
    };
  }
}

// Scoped fallback (Pattern 4): parse-only structural check when ajv is unavailable.
// Verifies the file is valid JSON. If the schema declares a top-level `type`
// trivially derivable without $ref resolution, asserts the parsed data matches it.
// Does NOT do constraint checking, format validation, $ref resolution, or anything
// beyond parse + top-level type. SKILL.md is explicit about this scope gap.
function validateFileInline(filePath, schemaPath) {
  let data;
  try {
    data = readJson(filePath);
  } catch (err) {
    return {
      file: filePath,
      schema: schemaPath,
      status: 'ERROR',
      mode: 'inline',
      note: 'Structural check only; schema validation not performed.',
      errors: [{ path: '/', message: `Parse failed: ${err.message}`, keyword: 'parse', params: {} }]
    };
  }

  // Try to load the schema's top-level type for a single trivial assertion.
  // If schema is malformed or has no straightforward type, treat as PASS at the
  // structural level (the file parsed) and surface the limitation.
  let declaredType = null;
  try {
    const schema = readJson(schemaPath);
    if (typeof schema.type === 'string') {
      declaredType = schema.type;
    }
  } catch {
    // Schema unreadable in inline mode is non-fatal — parse-only passed.
  }

  if (declaredType) {
    const actualType = Array.isArray(data) ? 'array' : (data === null ? 'null' : typeof data);
    const matches = actualType === declaredType
      || (declaredType === 'integer' && actualType === 'number' && Number.isInteger(data))
      || (declaredType === 'object' && actualType === 'object' && !Array.isArray(data) && data !== null);
    if (!matches) {
      return {
        file: filePath,
        schema: schemaPath,
        status: 'FAIL',
        mode: 'inline',
        note: 'Structural check only; schema validation not performed.',
        errors: [{ path: '/', message: `Top-level type mismatch: schema declares "${declaredType}", file is "${actualType}"`, keyword: 'type', params: { expected: declaredType, actual: actualType } }]
      };
    }
  }

  return {
    file: filePath,
    schema: schemaPath,
    status: 'PASS',
    mode: 'inline',
    note: 'Structural check only; schema validation not performed.',
    errors: []
  };
}

// --- Main ---

const files = discoverFiles();
const results = [];
const summary = { total: files.length, passed: 0, failed: 0, skipped: 0, unchecked: 0 };

function errorResult(filePath, message, keyword = 'parse') {
  return {
    file: filePath,
    schema: null,
    status: 'ERROR',
    mode: inlineMode ? 'inline' : 'schema',
    errors: [{ path: '/', message, keyword, params: {} }]
  };
}

// Validates one discovered file and returns its result, or null when the file
// declares no $schema during a scan (skipped without a result entry).
function processFile(filePath) {
  const declared = getSchemaRef(filePath);
  if (declared.error) return errorResult(filePath, declared.error, declared.keyword);
  const schemaRef = declared.ref;
  if (!schemaRef) {
    // A file named explicitly gets an explicit answer; files found by a scan
    // without a $schema are simply not schema-referenced, so they stay quiet.
    return mode === 'single'
      ? { file: filePath, schema: null, status: 'SKIPPED', reason: 'No $schema declared in file' }
      : null;
  }

  let schema = resolveSchema(schemaRef, path.dirname(filePath));

  // Check for schema override when schema is missing
  const resolvedFilePath = path.resolve(filePath);
  if (schema && schema.type === 'missing' && schemaOverrides.has(resolvedFilePath)) {
    const overridePath = schemaOverrides.get(resolvedFilePath);
    if (fs.existsSync(overridePath)) {
      schema = { type: 'file', ref: schemaRef, resolved: overridePath };
    }
  }

  if (!schema || schema.type === 'url' || schema.type === 'missing') {
    const reason = schema?.type === 'url'
      ? `Remote schema not supported: ${schema.ref}`
      : `Schema not found: ${schema?.ref || 'unknown'}`;
    return {
      file: filePath,
      schema: schema?.ref || null,
      status: 'SKIPPED',
      reason
    };
  }

  return inlineMode
    ? validateFileInline(filePath, schema.resolved)
    : validateFile(filePath, schema.resolved);
}

for (const filePath of files) {
  let result;
  try {
    result = processFile(filePath);
  } catch (err) {
    // One file must never abort the scan: report it and carry on.
    result = errorResult(filePath, err.message, 'internal');
  }
  if (!result) {
    summary.skipped++;
    continue;
  }
  results.push(result);

  if (result.status === 'SKIPPED') {
    summary.skipped++;
  } else if (result.status === 'PASS') {
    summary.passed++;
  } else if (result.status === 'UNCHECKED') {
    summary.unchecked++;
  } else {
    summary.failed++;
  }
}

const ok = summary.failed === 0 && summary.unchecked === 0;
const envelope = { ok, mode: inlineMode ? 'inline' : 'schema', results, summary };
if (!inlineMode) {
  // false when any schema used `format` and ajv-formats is not registered.
  envelope.formatsChecked = !results.some(r => r.formatsChecked === false);
}
if (inlineMode) {
  envelope.note = 'Structural check only; schema validation not performed. Install Node 24+ and ajv to enable full schema validation.';
}
console.log(JSON.stringify(envelope, null, 2));
process.exit(ok ? 0 : 1);
