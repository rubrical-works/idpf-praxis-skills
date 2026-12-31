# Using diff-review Without IDPF Framework

A lightweight, unanchored per-diff code review: a reviewer agent reads one commit range against an issue's acceptance criteria and your project charter, within a declared read budget, and returns a single JSON findings document with exactly one verdict. The skill is two JSON files and this guide; the reviewer is whatever read-only agent you spawn with the prompt below.

## What's Included

| File | Purpose |
|------|---------|
| `review-criteria.json` | The criteria the reviewer evaluates (id, severity, check, evidence), the read budget caps, the per-criterion findings policy, the verdict rule, and the opt-in `anti-pattern-analysis` extension |
| `review-criteria-schema.json` | JSON Schema (draft-07) that `review-criteria.json` validates against. Run any draft-07 validator with this schema over the criteria file after editing it; the criteria file's `$schema` names the draft-07 meta-schema, not this file |
| `output-schema.json` | JSON Schema (draft-07) for the findings document the reviewer returns. Self-contained, so any draft-07 validator can check a review before you act on it |

## Quick Start

> This is one approach. Adapt it to your project's structure.

1. Install the skill into your project (for example by placing it at `.claude/skills/diff-review/`).
2. When a branch is ready to merge, spawn a **read-only** agent with the prompt in the Worked Example below, filling in the commit range, the issue's acceptance criteria, the charter path and the design decision records that name a changed file (`none` when there are none). Give it nothing else: no summary of the change, no description from the implementer, no prior review.
3. Parse the agent's final message as JSON and validate it against `.claude/skills/diff-review/output-schema.json`.
4. Act on `verdict`: `fail` blocks the merge, `warn` merges with the findings attached, `pass` merges. Route each `findings[]` entry by its `criterion` id.

The reviewer reads `review-criteria.json` itself at review time, so changing a criterion or a budget cap never requires changing the prompt.

## Worked Example

The reviewer prompt for issue #142 on a branch `work/142` cut from `main`:

```text
You are a read-only code reviewer. Review ONLY the commit range main..work/142.

Inputs:
- Issue: #142. Acceptance criteria:
  - [ ] POST /sessions returns 201 with a session id for valid credentials
  - [ ] POST /sessions returns 401 for invalid credentials, without a stack trace in the body
  - [ ] Unit tests cover both responses
  Files to modify: src/routes/sessions.js, src/auth/verify.js, tests/routes/sessions.test.js
- Charter: CHARTER.md
- Domain ids: none
- Design decision records that name a changed file: docs/decisions/session-errors.md

Not inputs: you have not been given the implementer's summary, and you must not
ask for it or infer one from commit messages. Judge the diff against the
acceptance criteria and the charter only, with one exception: the design
decision records listed above.

Procedure:
1. Read .claude/skills/diff-review/review-criteria.json from disk. Read every design
   decision record listed above. A behavior a record deliberately chose is not a
   defect: report it as pass under the criterion that would have raised it, with
   evidence citing the record. A record added or edited within main..work/142
   excuses nothing in that range.
2. Count first: run git diff --numstat main...work/142 (three dots: merge-base form) and
   git log --oneline main..work/142 (two dots: the commit range).
   Record the file list, line counts and commits in the budget block before reading any hunk.
   A numstat row of - - is a binary file: list it in budget.binaryFiles, count it as 0 lines,
   never invent a count for it.
3. Read hunks with function context: run git diff -W main...work/142, which widens each hunk
   to its whole enclosing function. A file with no enclosing function (JSON, YAML, TOML,
   Markdown, plain text, CSV, a lock file) is read hunk-only instead: run
   git diff main...work/142 -- <path>, without -W, and count it at its hunk lines.
   Read within budget.filesReadInFull and budget.diffLinesReadInFull, in budget.readOrder,
   and set budget.lineCountBasis to "function-context" when every file was read with -W,
   "hunk-only" when every file was read without it, and "mixed" when the range holds both.
   List any file you could not read in full in budget.countedNotRead. Never drop one silently.
4. For each changed function, search the same file for its callers (a search, not a full-file
   read) and judge the change against those call sites.
5. Evaluate every entry in criteria[]. Emit at least one finding per criterion: one pass
   finding when it holds, one finding per violation otherwise, at the criterion's severity.
   Give each warn and fail finding a title by the rule in findingsPolicy.title.
6. Derive the verdict from the verdict rule in review-criteria.json.

Output: your final message is ONE JSON document valid against
.claude/skills/diff-review/output-schema.json, and nothing else. No prose before or after it.
```

The findings document the reviewer returned:

```json
{
  "issue": 142,
  "range": "main..work/142",
  "reviewedAt": "2026-10-18T14:05:00Z",
  "budget": {
    "filesListed": 4,
    "filesReadInFull": 4,
    "diffLinesListed": 186,
    "diffLinesRead": 316,
    "countedNotRead": [],
    "binaryFiles": [],
    "lineCountBasis": "function-context"
  },
  "findings": [
    { "criterion": "hunk-maps-to-ac", "file": "src/routes/sessions.js", "line": 18, "status": "pass", "evidence": "Hunks at lines 18-44 implement the 201 and 401 responses (AC1, AC2)." },
    { "criterion": "hunk-maps-to-ac", "file": "src/auth/verify.js", "line": 9, "status": "pass", "evidence": "Credential check used by both responses (AC1, AC2)." },
    { "criterion": "hunk-maps-to-ac", "file": "src/routes/health.js", "line": 3, "status": "warn", "evidence": "unrelated: adds a version string to the health endpoint; no AC asks for it.", "title": "Health endpoint version string lands under an issue that does not ask for it (health.js)" },
    { "criterion": "scope-declared", "file": "src/routes/health.js", "line": null, "status": "fail", "evidence": "Changed file is absent from Files to modify (src/routes/sessions.js, src/auth/verify.js, tests/routes/sessions.test.js).", "title": "Branch changes the health route, outside the issue's declared scope (health.js)" },
    { "criterion": "tests-present", "file": "tests/routes/sessions.test.js", "line": 12, "status": "pass", "evidence": "Tests 'returns 201 with a session id' and 'returns 401 without a stack trace' cover AC1 and AC2." },
    { "criterion": "tests-authentic", "file": "tests/routes/sessions.test.js", "line": 31, "status": "pass", "evidence": "Both tests drive the route through the HTTP layer and assert on the response body, not on verify() internals." },
    { "criterion": "charter-conventions", "file": null, "line": null, "status": "pass", "evidence": "Express and Jest only; both are in the charter Tech Stack." },
    { "criterion": "security-obvious", "file": "src/routes/sessions.js", "line": 40, "status": "pass", "evidence": "401 body is the fixed string 'invalid credentials'; the caught error is logged, not returned." },
    { "criterion": "commit-refs", "file": null, "line": null, "status": "pass", "evidence": "3 commits (a1f09c2, 7be4d10, c93e5a7) each carry Refs #142." },
    { "criterion": "spelling-policy", "file": null, "line": null, "status": "pass", "evidence": "No spelling policy declared in CHARTER.md." },
    { "criterion": "no-debug-leftovers", "file": "src/auth/verify.js", "line": 22, "status": "warn", "evidence": "console.log('verify', username) left in the credential path.", "title": "Credential check logs every username it verifies (verify.js)" },
    { "criterion": "error-path-outcome", "file": "src/routes/sessions.js", "line": 38, "status": "pass", "evidence": "The catch around verify() responds 401 and returns; no path after a failed verify sends 201." },
    { "criterion": "edge-input", "file": "src/auth/verify.js", "line": 9, "status": "pass", "evidence": "Rejects a missing, null or empty username or password before comparing; credentials are compared whole, never by substring." },
    { "criterion": "path-containment", "file": null, "line": null, "status": "pass", "evidence": "No path in the range is built from external input." },
    { "criterion": "state-composition", "file": "src/routes/sessions.js", "line": 30, "status": "pass", "evidence": "Creates a new session entry; does not rewrite the session store or any shared structure." },
    { "criterion": "external-contract", "file": null, "line": null, "status": "pass", "evidence": "No external CLI or API is called in the range." },
    { "criterion": "cross-site-inconsistency", "file": "src/routes/sessions.js", "line": 18, "status": "pass", "evidence": "Both branches of the handler call verify() the same way, and the caller search finds no other call site of the changed route function in the file." },
    { "criterion": "partial-failure-and-race", "file": "src/routes/sessions.js", "line": 30, "status": "pass", "evidence": "The session entry is created in one insert after verify() succeeds; no step runs before it that a failure would leave half-done." },
    { "criterion": "time-bound", "file": null, "line": null, "status": "pass", "evidence": "The range adds no process spawn, network call or file-system walk; verify() compares against the in-memory user store." }
  ],
  "verdict": "fail"
}
```

The gate blocks the merge on the `scope-declared` fail, and the two warnings travel with it: the unrelated health-endpoint hunk and the leftover `console.log`. Nothing in the document needs a human to read prose to act on it.

`diffLinesListed` is the numstat total of added and removed lines; `diffLinesRead` is larger because it counts the function-context lines `git diff -W` returned, the basis `lineCountBasis` names and the `diffLinesReadInFull` cap is measured in.

## Function Context Example

A defect can live between a new line and unchanged lines of the same function, where the hunk alone never shows it. This change adds an early return to a rule-copy step. The hunk-only read, `git diff main...work/206`, shows three lines of context either side:

```diff
--- a/src/upgrade/copy-rules.js
+++ b/src/upgrade/copy-rules.js
@@ -17,6 +17,7 @@ function copyRules(srcDir, dest) {
   }
   fs.mkdirSync(dest, { recursive: true });
 
+  if (files.length === 0) return { success: true, copied: 0, warnings: [] };
   for (const file of files) {
     fs.copyFileSync(path.join(srcDir, file), path.join(dest, file));
   }
```

Nothing there is wrong: an empty rule list copies nothing, and the early return says so. The function-context read, `git diff -W main...work/206`, widens the same hunk to the whole of `copyRules`:

```diff
--- a/src/upgrade/copy-rules.js
+++ b/src/upgrade/copy-rules.js
@@ -10,15 +10,16 @@ const log = require('../log');
 function copyRules(srcDir, dest) {
   const warnings = [];
   let files = [];
   if (fs.existsSync(srcDir)) {
     files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.md'));
   } else {
     warnings.push(`rules source ${srcDir} is missing`);
   }
   fs.mkdirSync(dest, { recursive: true });
 
+  if (files.length === 0) return { success: true, copied: 0, warnings: [] };
   for (const file of files) {
     fs.copyFileSync(path.join(srcDir, file), path.join(dest, file));
   }
   return { success: true, copied: files.length, warnings };
 }
```

Now the unchanged `else` branch is in view: `files` is empty whenever the rule list is empty, including when the source directory is missing, and in that case the `else` branch has already pushed a warning. The new return replaces `warnings` with an empty array, so a missing rules source is reported as a clean success with nothing to warn about. The findings document, trimmed to that finding:

```json
{
  "issue": 206,
  "range": "main..work/206",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 1, "diffLinesRead": 16, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "error-path-outcome", "file": "src/upgrade/copy-rules.js", "line": 20, "status": "fail", "evidence": "The new early return reports { success: true, warnings: [] } whenever files is empty, and files is empty when srcDir is missing (as well as when it holds no .md files), after the unchanged else branch at line 16 has already run `warnings.push` for that failure. The promised warning is dropped and the missing source is reported as success." }
  ],
  "verdict": "fail"
}
```

## Correctness Criteria Examples

The correctness criteria ask whether the changed logic is correct, not only whether it is in scope and tested. Each example below is a short diff, shown as the function-context read returns it (each hunk widened to its whole enclosing function, so `diffLinesRead` counts those lines), showing a defect the criterion catches, and the findings document it produces. To keep them short, each document is trimmed to the finding being illustrated. A real review still emits at least one finding for every criterion, as the Worked Example above does.

### `error-path-outcome`

A copy step whose failure is logged but still reported as a clean success:

```diff
--- a/src/upgrade/copy-rules.js
+++ b/src/upgrade/copy-rules.js
@@ -11,6 +11,10 @@
 function copyRules(files, dest) {
   for (const file of files) {
-    fs.copyFileSync(file, path.join(dest, path.basename(file)));
+    try {
+      fs.copyFileSync(file, path.join(dest, path.basename(file)));
+    } catch (err) {
+      log.warn(`could not copy ${file}: ${err.message}`);
+    }
   }
   return { success: true, copied: files.length };
 }
```

```json
{
  "issue": 201,
  "range": "main..work/201",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 6, "diffLinesRead": 11, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "error-path-outcome", "file": "src/upgrade/copy-rules.js", "line": 15, "status": "fail", "evidence": "The catch logs the failed copy and continues; the function still returns { success: true, copied: files.length }, so a failed copy is reported as a clean upgrade." }
  ],
  "verdict": "fail"
}
```

### `edge-input`

A tech-stack detector that matches a substring where a whole word is meant:

```diff
--- a/src/charter/detect-stack.js
+++ b/src/charter/detect-stack.js
@@ -4,3 +4,3 @@ const LANGUAGES = ['java', 'go', 'rust', 'python'];
 function detectLanguages(text) {
-  return LANGUAGES.filter((lang) => text.split(/\s+/).includes(lang));
+  return LANGUAGES.filter((lang) => text.toLowerCase().includes(lang));
 }
```

```json
{
  "issue": 202,
  "range": "main..work/202",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 2, "diffLinesRead": 4, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "edge-input", "file": "src/charter/detect-stack.js", "line": 5, "status": "warn", "evidence": "includes() is a substring match: 'JavaScript' yields java and 'Django' yields go. The input is the Tech Stack table of the project's CHARTER.md, a real file whose rows name JavaScript and Django. The lowercase comparison is wanted, but the match must be whole-word." }
  ],
  "verdict": "warn"
}
```

### `path-containment`

Rule paths read from a downloaded manifest and joined onto the project root unchecked:

```diff
--- a/src/hub/setup-rules.js
+++ b/src/hub/setup-rules.js
@@ -19,3 +19,6 @@
 function installRules(manifest, projectRoot) {
-  // rules are copied by the hub installer
+  for (const rule of manifest.rules) {
+    const target = path.join(projectRoot, rule.path);
+    fs.writeFileSync(target, rule.content);
+  }
 }
```

```json
{
  "issue": 203,
  "range": "main..work/203",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 5, "diffLinesRead": 7, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "path-containment", "file": "src/hub/setup-rules.js", "line": 21, "status": "fail", "evidence": "rule.path comes from the downloaded manifest and is joined onto projectRoot with no check; a value such as ../../.ssh/config or an absolute path writes outside the project." }
  ],
  "verdict": "fail"
}
```

### `state-composition`

A pull that writes every hub command over the project's copy, including commands the project owns:

```diff
--- a/src/hub/pull-commands.js
+++ b/src/hub/pull-commands.js
@@ -7,7 +7,5 @@
 function pullCommands(hubDir, projectDir) {
   for (const name of fs.readdirSync(hubDir)) {
-    if (isManaged(path.join(projectDir, name))) {
-      fs.copyFileSync(path.join(hubDir, name), path.join(projectDir, name));
-    }
+    fs.copyFileSync(path.join(hubDir, name), path.join(projectDir, name));
   }
 }
```

```json
{
  "issue": 204,
  "range": "main..work/204",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 4, "diffLinesRead": 8, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "state-composition", "file": "src/hub/pull-commands.js", "line": 9, "status": "warn", "evidence": "The isManaged() guard is removed, so the pull replaces project-owned command files whole; the project's own edits to an extensible command are reverted on every pull." }
  ],
  "verdict": "warn"
}
```

### `external-contract`

A bare `npm` spawned without a shell, which Windows does not resolve:

```diff
--- a/src/project/install.js
+++ b/src/project/install.js
@@ -3,3 +3,3 @@ const { spawnSync } = require('child_process');
 function installDependencies(cwd) {
-  return spawnSync('npm.cmd', ['ci'], { cwd, shell: false });
+  return spawnSync('npm', ['ci'], { cwd, shell: false });
 }
```

```json
{
  "issue": 205,
  "range": "main..work/205",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 2, "diffLinesRead": 4, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "external-contract", "file": "src/project/install.js", "line": 4, "status": "warn", "evidence": "spawnSync('npm') without a shell assumes the executable is named npm; on Windows it is npm.cmd, so the call fails with ENOENT. No test or recorded output in the range shows the name was checked per platform." }
  ],
  "verdict": "warn"
}
```

### `cross-site-inconsistency`

A setting whose writer moved to a new key while its reader, further down the same file, did not:

```diff
--- a/src/config/store.js
+++ b/src/config/store.js
@@ -4,4 +4,4 @@
 function saveReviewMode(cfg, mode) {
-  cfg.reviewMode = mode;
+  cfg.review = { ...cfg.review, mode };
   return write(cfg);
 }
```

```json
{
  "issue": 209,
  "range": "main..work/209",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 2, "diffLinesRead": 5, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "cross-site-inconsistency", "file": "src/config/store.js", "line": 5, "status": "warn", "evidence": "src/config/store.js:5 now writes cfg.review.mode, but its reader loadReviewMode at src/config/store.js:12, found by the same-file caller search, still reads cfg.reviewMode. The saved mode is never read back, so the default always applies.", "sites": [{ "file": "src/config/store.js", "line": 12 }] }
  ],
  "verdict": "warn"
}
```

### `partial-failure-and-race`

A reinstall that removes the current hub before the new one has downloaded:

```diff
--- a/src/upgrade/install-hub.js
+++ b/src/upgrade/install-hub.js
@@ -20,4 +20,5 @@
 async function installHub(dir, version) {
+  fs.rmSync(dir, { recursive: true, force: true });
   await downloadAndExtract(version, dir);
   return { ok: true, version };
 }
```

```json
{
  "issue": 210,
  "range": "main..work/210",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 1, "diffLinesRead": 5, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "partial-failure-and-race", "file": "src/upgrade/install-hub.js", "line": 21, "status": "warn", "evidence": "Step order: line 21 removes the installed hub before downloadAndExtract at line 22 has succeeded. A network error or a bad archive leaves no hub at all, and nothing restores the previous version; extracting to a temporary directory and swapping it in afterwards would not." }
  ],
  "verdict": "warn"
}
```

### `time-bound`

A session-start hook that gains a network call with no timeout:

```diff
--- a/src/hooks/session-start.js
+++ b/src/hooks/session-start.js
@@ -30,4 +30,5 @@
 function branchStatus(cwd) {
+  execFileSync('git', ['fetch', '--quiet'], { cwd });
   const out = execFileSync('git', ['status', '-sb'], { cwd, encoding: 'utf8' });
   return parseStatus(out);
 }
```

```json
{
  "issue": 211,
  "range": "main..work/211",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 1, "diffLinesRead": 5, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "time-bound", "file": "src/hooks/session-start.js", "line": 31, "status": "warn", "evidence": "execFileSync('git', ['fetch']) at line 31 is a network call with no timeout option, inside a session-start hook that the host kills after 10 seconds. A slow or unreachable remote holds the hook until it is killed, and the status it builds is never printed. A timeout well under 10 seconds bounds it." }
  ],
  "verdict": "warn"
}
```

## Findings Policy Examples

`findingsPolicy.describedDefect` makes a defect the reviewer writes down a `warn` or `fail`, never a `pass`. Calling it an observation, pre-existing or outside the acceptance criteria does not change its status; `preExisting` and `outsideScope` record its age and scope so a consumer can file it rather than fix it. The diffs are shown in function-context form, as the Read Budget reads them.

### A defect outside the acceptance criteria

The issue's only acceptance criterion is "`status --json` prints the issues as one JSON object". The change also sorts the list, which no criterion asks for:

```diff
--- a/src/cli/status.js
+++ b/src/cli/status.js
@@ -8,3 +8,5 @@
 function printStatus(issues, opts) {
-  for (const n of issues) console.log(`#${n}`);
+  const sorted = [...issues].sort();
+  if (opts.json) return console.log(JSON.stringify({ issues: sorted }));
+  for (const n of sorted) console.log(`#${n}`);
 }
```

A reviewer once passed this as "outside AC scope". Under the policy it is an `edge-input` warning that carries `outsideScope: true`:

```json
{
  "issue": 207,
  "range": "main..work/207",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 4, "diffLinesRead": 6, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "edge-input", "file": "src/cli/status.js", "line": 9, "status": "warn", "outsideScope": true, "evidence": "sort() with no comparator orders the issue numbers as strings, so [9, 10] prints as [10, 9] in both the JSON and the text output. The numbers are the integer issue numbers the GitHub REST API documents, so any repository with both a one-digit and a two-digit issue number produces such a list. No acceptance criterion asks for the sort; the defect is in the changed hunk all the same." }
  ],
  "verdict": "warn"
}
```

### An unhandled throw under `error-path-outcome`

A CLI that promises one JSON result on stdout gains a step that can throw or reject:

```diff
--- a/src/cli/sync.js
+++ b/src/cli/sync.js
@@ -12,4 +12,5 @@
 async function main(args) {
   const result = { ok: true, synced: [] };
+  result.synced = await pullAll(readManifest(args.manifest));
   process.stdout.write(JSON.stringify(result) + '\n');
 }
```

Nothing here reports success after a failure, and that was once the reason to pass it: "it throws, so it is not reported as success". The failure is unhandled, which `error-path-outcome` now counts:

```json
{
  "issue": 208,
  "range": "main..work/208",
  "budget": { "filesListed": 1, "filesReadInFull": 1, "diffLinesListed": 1, "diffLinesRead": 5, "countedNotRead": [], "binaryFiles": [], "lineCountBasis": "function-context" },
  "findings": [
    { "criterion": "error-path-outcome", "file": "src/cli/sync.js", "line": 14, "status": "fail", "evidence": "readManifest throws on a missing or malformed manifest and pullAll rejects on a network error; the added line has no catch and main has none, so the failure is unhandled. The CLI promises one JSON result on stdout and instead exits with a stack trace and no JSON." }
  ],
  "verdict": "fail"
}
```

## Finding Titles

A consumer that files an unresolved `warn` or `fail` finding as an issue needs a title. Built from the criterion phrase, the file and line, and the first sentence of `evidence`, it opens with a location and is cut off mid-thought, because evidence is written to locate the defect. Issues filed that way were routinely renamed by hand, and every rename took the same shape: the wrong behavior and its condition from the caller's or user's side, the component named, no criterion phrase, line number, hash or code, never clipped. `findingsPolicy.title` asks the reviewer to write that title, since it has just worked out the consequence and every later step sees only the evidence.

Two filed titles and the names they were renamed to:

| Filed as | Renamed to |
|---|---|
| Change can stop halfway or interleave: framework-versions.ts:272 — commitVersionedInstall unlinks the framework_root… | Failed commitVersionedInstall can leave the hub with no framework_root (framework-versions.ts) |
| Counterpart left on the old behavior: skill.ts:249 — skill:projects-progress reports total: projects.length (the… | Skills upgrade progress total counts projects the pre-flight deregistered (skill.ts) |

The left column is what a reader cannot act on: the criterion phrase says which check fired, not what breaks, and the clipped evidence stops before the consequence. The right column states the consequence and the condition, and puts the file in parentheses. Aim for about 90 characters; `output-schema.json` rejects a title over 120, and a longer one is rewritten, never clipped. A `pass` finding carries no title. The worked findings document above shows a title on each of its three non-pass findings.

## Customization

The JSON is self-contained. You can:

- **Add a criterion** — append an entry to `criteria[]` with a unique `id`, a `severity` of `fail` or `warn`, and a `check` and `evidence` line. Validate the result against `review-criteria-schema.json`.
- **Change a severity** — edit the criterion's `severity`. The verdict rule reads severities, so no other change is needed.
- **Resize the read budget** — edit `budget.filesReadInFull` and `budget.diffLinesReadInFull`, or pass overrides in the prompt.
- **Add an extension** — add an entry under `extensions` naming a `domainId`, the checklist `path` and a `criterionPrefix`; it stays opt-in unless you set `loadedByDefault` to `true`.
- **Validate a review** — check the returned document against `output-schema.json` before acting on it; a document that fails validation is a reviewer failure, not a verdict.

## How IDPF Projects Use This

In IDPF projects the Merge-Back Review Gate of concurrent `/work --nonstop` spawns the reviewer Agent with a prompt built from this template, reads `.claude/skills/diff-review/review-criteria.json` at review time, validates the returned document against `.claude/skills/diff-review/output-schema.json`, and acts on `verdict` before a member's worktree branch is merged back. The approach above replicates that for any Claude Code project.
