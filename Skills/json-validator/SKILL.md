---
name: json-validator
description: Validates JSON files against the JSON Schema each one names in its $schema field. Use when checking JSON or config files against a schema, or when the user mentions JSON Schema validation.
type: invokable
argument-hint: "[file.json] [--all] [--dir path] [--inline]"
allowed-tools: Read, Grep, Glob, Bash
version: "1.1.1"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: analysis
relevantTechStack: [json, json-schema, ajv, validation]
copyright: "Rubrical Works (c) 2026"
---
# JSON Validator
## Runtime Requirements
| Path | Requires | What it does |
|---|---|---|
| **Primary (default)** | Node 24+, `ajv` 8+, and `ajv-formats` for `format` checks | JSON Schema validation: draft-07, 2019-09 or 2020-12, `$ref` to local schema files, all constraint keywords. |
| **Scoped fallback (`--inline`)** | Node 24+ (without Node, see [Without Node](#without-node)) | Parse-only structural check: valid JSON syntax and top-level `type`. **No constraint checking, no `$ref` resolution, no format validators.** |
Install for the primary path: `npm install ajv@^8 ajv-formats`
The schema's own `$schema` selects the draft; any other or missing value is read as draft-07. Referenced schema files are read with the root schema's draft.
## Arguments
| Argument | Description |
|----------|-------------|
| `[file.json]` | Validate a single JSON file |
| `--all` | Scan the current directory and subdirectories for JSON files with `$schema` references |
| `--dir path` | Scan a specific directory and subdirectories |
| `--inline` | Run the scoped fallback (no `ajv` required) |
If no arguments are provided, prompt the user to choose a mode.
## Workflow
### Step 1: Run the Script
Run from the project root, adding `--inline` when the user passed it:
```bash
node "${CLAUDE_SKILL_DIR}/scripts/validate.js" <file.json>
node "${CLAUDE_SKILL_DIR}/scripts/validate.js" --all
node "${CLAUDE_SKILL_DIR}/scripts/validate.js" --dir <path>
```
The script finds files, resolves each `$schema` relative to the JSON file, validates and prints a JSON envelope. Scans skip `node_modules`, `.git`, build output, `.gitignore` entries, `package-lock.json` and `tsconfig.json`. Report what the script returns rather than searching for files or validating by hand.
If the envelope has `mode: "preflight-failure"` (`ajv` is missing or older than 8), show it to the user verbatim and offer to re-run with `--inline`.
### Step 2: Handle Skipped Schemas
- **`Schema not found`:** ask the user "Schema `{$schema value}` not found for `{file}`. Provide schema path, or skip?" Given a path, re-run with `--schema-override "file=schemaPath"`.
- **`Remote schema not supported`:** report the file as skipped. The script does not fetch remote schemas, and a remote `$ref` inside a local schema is an `ERROR`.
### Step 3: Report Results
Report each file's status, grouped by file, with its schema and errors:
| Status | Meaning |
|--------|---------|
| PASS | The file satisfies its schema |
| FAIL | The file violates its schema |
| ERROR | The file or a schema could not be read or compiled, including an unresolved `$ref` |
| UNCHECKED | The schema uses `format` but `ajv-formats` is not installed, so formats were not checked |
| SKIPPED | No `$schema`, schema not found, or remote schema |
Never present `UNCHECKED` or `SKIPPED` as a pass. Finish with the passed, failed, unchecked and skipped counts from `summary`. If no file declared a `$schema`, say so.
An `--inline` result carries `mode: "inline"`: a pass means only that the file parsed and its top-level type matched. Say that schema validation was not performed.
## Without Node
Do the `--inline` check directly: read the JSON file and its schema, confirm the file parses, and, when the schema has a top-level string `type`, confirm the file's top-level value matches it. Report it as "Structural check only; schema validation not performed."
