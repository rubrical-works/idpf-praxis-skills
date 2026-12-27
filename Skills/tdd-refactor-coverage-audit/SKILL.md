---
name: tdd-refactor-coverage-audit
description: Audits newly added source files for paired tests during the TDD refactor phase. JSON-driven language conventions (TypeScript, JavaScript, Svelte, Vue, Python, Go, Rust, Ruby, Elixir, Java, Dart, GDScript, C#) with optional project overrides. Advisory only — never blocks the TDD gate. Use when a TDD cycle reaches the refactor phase, when checking whether new source files have tests, or when extending test pairing conventions for a language or project layout.
type: reference
disable-model-invocation: true
version: "1.7.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: testing
relevantTechStack: [tdd, testing]
defaultSkill: true
copyright: "Rubrical Works (c) 2026"
---
# TDD Refactor Coverage Audit
Companion to `tdd-process` and `tdd-refactor-phase`: audits, via a bundled JSON conventions file, whether source files added since a reference commit have paired tests. **Advisory only**: warnings never block the TDD gate.
## Runtime Requirements
**No-Runtime Fallback Pattern** (`SKILL-DEVELOPMENT-GUIDE.md` → No-Runtime Fallback Pattern); preflight chooses the path:
| Path | Requires | What it does |
|---|---|---|
| **Primary (default)** | Node 24+ on `PATH` | Runs `scripts/test-coverage-audit.js`: deterministic, sub-second pairing check driven by the conventions JSON. |
| **Fallback** | None (Claude inline) | Claude applies the same rules by hand (`git diff` + conventions JSON), emits the same fields. |
Both emit the same structural fields (`newSources`, `pairedSources`, `missingTests[]`, `undetermined[]`, `undeterminedCount`, `classes`, `coverage`, `diagnostics`); only formatting may differ (key order, indentation).
### Preflight
1. **Check Node:** `node --version` available?
2. **If yes (primary path):** invoke the script per "Invocation" below. Done.
3. **If no (fallback path):** Surface the Pattern 4 diagnostic — *"This audit pairs newly added source files with their expected test files using language conventions. The Node script is the primary path; without Node, Claude can perform the same pairing inline by reading the convention JSON + running `git diff` via the Bash tool. The result is structurally equivalent and remains advisory. Or install Node 24+ for the deterministic primary path."* Then execute the **Fallback Procedure**.
### Fallback Procedure
Without Node, audit inline, following the order-dependent steps as numbered.
1. **Read the conventions:** `.claude/skills/tdd-refactor-coverage-audit/resources/test-coverage-conventions.json` (`resources/` beside this file). It defines `languages` (each with `sourceExtensions[]`, `testPatterns[]`, optional `excludePatterns`, `inlineTests`, `pairingScope`, `classes`), `excludePaths[]`, `ignoredSourcePatterns[]`, `flowAnnotation`, `contractAnnotation`, `minTestCoverageRatio` (default 0).
2. **Merge the project override.** If `framework-config.json` at the project root has a `testCoverageAudit` block: `additionalLanguages` entries go **ahead of** bundled ones (a bundled key replaces that entry), `ignoredSourcePatterns` is unioned with the bundled list, `excludePaths` concatenated onto it, `minTestCoverageRatio` taken when present. Then the **first** entry in that order claiming a file's extension is its language. An entry whose every extension is claimed ahead of it goes in `diagnostics.unreachableLanguageEntries` as `{ name, shadowedBy }`.
3. **List added files:** `git diff --name-status --diff-filter=A <since-commit>..HEAD`.
4. **For each added file, in this order:**
   1. Matches an `excludePaths` glob → skip. If **test-shaped** (matches some language's `testPatterns` with `{dir}` and `{stem}` opened to anything), add `{ file, rule: "excludePaths" }` to `diagnostics.skippedTestFiles`.
   2. Test-shaped → a test, not a source: classify and go to next file; `ignoredSourcePatterns` does not apply.
      - In one of its language's `classes.flow.locations` → **flow**. Read only its **leading comment block** for `@covers <ref>` (repeatable) and `@flow <name>`: at least one tag → `flow.declared` with `{ file, covers[], flow }`; none → `flow.undeclared` with `{ file, hint }`.
      - Else leading comment block carries `@subject <path-or-name>` (repeatable) → **contract**, counted `byTag`; or matches a `classes.contract.exempt` glob → contract, counted `byExempt`. A `@subject` containing a separator or ending in an extension is a path: if absent under the project root, add `{ file, subject }` to `missingSubjects`.
      - Else → **module**.
      - A recognised tag with no value goes in `diagnostics.malformedAnnotations` as `{ file, text }`.
   3. Matches an `ignoredSourcePatterns` glob → skip.
   4. No language claims its extension → count it in `diagnostics.unrecognizedExtensions` (`"(none)"` for no extension), skip.
   5. Matches one of its language's `excludePatterns` → skip.
   6. **Itself a test** (matches a `testPatterns` entry with `{dir}` set to its own directory, `{stem}` to `*`) → skip. Keep `{stem}` open: the stem of `foo.test.js` is `foo.test`, so an expanded candidate would be `foo.test.test.js`.
   7. A source: count in `newSources` and pair it.
      - `pairingScope: directory` → paired when **any** file in its own directory matches the language's test shape.
      - Otherwise substitute `{stem}` (filename without extension) and `{dir}` (source's relative directory) into each `testPatterns` entry; paired when a result exists. A result with `*` or `**` is a glob: match against project files (Glob tool or `git ls-files`), not `test -f`. A file in a flow location never pairs a source by stem.
      - `inlineTests: true` (Rust) → also paired when the source contains `#[cfg(test)]` or `mod tests {`.
      - Not paired → hold as unpaired, with candidates checked.
5. **Settle unpaired sources, once per language, after the loop.** If no test-shaped file of that language exists anywhere in the project, **or** no source of that language paired this run, the conventions cannot express the layout: all its unpaired sources go in `undetermined[]` as `{ file, language, checked }`. Otherwise each goes in `missingTests[]` as `{ file, language, expected }`.
6. **Emit the Output table fields** as JSON or prose: `newSources`, `pairedSources`, `missingTests[]`, `undetermined[]`, `undeterminedCount`, `classes`, `coverage` (`pairedSources / (pairedSources + missingTests.length)`, `1.0` when that denominator is `0`), `minTestCoverageRatio`, `diagnostics`. Advisory only — do not halt the workflow.
## When to Use
- After GREEN in the TDD REFACTOR phase, to check for source files added without tests
- Extending pairing conventions for a new language without code
## Invocation
```bash
node .claude/skills/tdd-refactor-coverage-audit/scripts/test-coverage-audit.js \
  --since-commit <sha>
```
| Flag | Description |
|------|-------------|
| `--since-commit <sha>` | Comparison commit (required unless `--config-only`) |
| `--config-only` | Print resolved config (conventions + overrides, precedence order) and exit |
| `--project-root <path>` | Override project root (default: `git rev-parse --show-toplevel`) |
| `-h`, `--help` | Show usage |
Pure Node, no dependencies; reads nothing outside the skill directory and the audited project.
## Output
JSON to stdout:
```json
{
  "ok": true,
  "newSources": 5,
  "pairedSources": 3,
  "missingTests": [
    {
      "file": "src/lib/foo.ts",
      "language": "typescript",
      "expected": ["src/lib/foo.test.ts", "src/lib/__tests__/foo.ts"]
    }
  ],
  "undetermined": [
    {
      "file": "src/pkg/loader.py",
      "language": "python",
      "checked": ["src/pkg/test_loader.py", "tests/test_loader.py"]
    }
  ],
  "undeterminedCount": 1,
  "classes": {
    "module": { "sources": 5, "paired": 3, "unpaired": 1, "coverage": 0.75 },
    "flow": { "declared": 1, "undeclared": 1, "declarations": [], "undeclaredSpecs": [] },
    "contract": { "declared": 1, "byTag": 1, "byExempt": 0, "declarations": [], "missingSubjects": [] }
  },
  "coverage": 0.75,
  "minTestCoverageRatio": 0,
  "diagnostics": {
    "unrecognizedExtensions": { ".kt": 82, "(none)": 3 },
    "unreachableLanguageEntries": [],
    "malformedAnnotations": [],
    "skippedTestFiles": []
  }
}
```
| Field | Meaning |
|-------|---------|
| `ok` | `true` if the audit ran cleanly; `false` only on schema/git errors. |
| `newSources` | Newly added source files matched by some language. |
| `pairedSources` | Those with at least one matching test file. |
| `missingTests[]` | Per-file warnings with the patterns checked. |
| `undetermined[]` | `{ file, language, checked }` for sources whose language was detected but whose layout the conventions cannot read. **Not** a missing test. |
| `undeterminedCount` | Length of `undetermined[]`. |
| `coverage` | `pairedSources / (pairedSources + missingTests.length)`; 1.0 when that denominator is 0. Excludes undetermined sources. |
| `minTestCoverageRatio` | Optional project floor (advisory, informational). |
| `classes` | The three test classes, each with its **own** denominator. Always present. See **Test Classes**. |
| `classes.module` | `sources` / `paired` / `unpaired` for stem-paired tests (same numbers as top level). **`coverage` appears only when `module.sources` is above 0** (no misleading `0%`). |
| `classes.flow` | `declared` / `undeclared` counts for specs in a `classes.flow` location, listed in `declarations` and `undeclaredSpecs`. See **Flow Annotation Reader**. |
| `classes.contract` | `declared` (total), `byTag`, `byExempt`, `declarations`, `missingSubjects`. A contract test is never listed as an orphan. See **Contract Annotation Reader**. |
| `diagnostics` | What the audit could **not** account for. Always present. |
| `diagnostics.unrecognizedExtensions` | Extension → count of added files matching no language; `"(none)"` if extensionless; `{}` if all recognized. |
| `diagnostics.unreachableLanguageEntries` | `{ name, shadowedBy }` per unreachable language entry; `[]` if none. See **Which entry claims a file**. |
| `diagnostics.malformedAnnotations` | `{ file, text }` per recognised tag with no value; `[]` if none. |
| `diagnostics.skippedTestFiles` | `{ file, rule }` per test file skipped before classification (`rule` always `excludePaths`); `[]` if none. See **Skip lists and test classification**. |
**Missing tests never cause a non-zero exit.** Exit `2` is reserved for schema validation failures and usage errors.
### Reading `coverage`
- **Read `undeterminedCount` and `diagnostics.unrecognizedExtensions` with it.** `coverage` covers only files the audit understood: 1.0 beside a non-empty `undetermined[]` means unreadable layout, not fully tested; beside `".vue": 82`, 82 files never entered the denominator.
- **`undetermined` when:** no test-shaped file of its language exists, or some exist but no source of that language paired anywhere. A project that pairs somewhere understands its layout, so an unpaired source there is missing a test.
- **Known imprecision:** a monorepo pairing in one package only reports `missingTests` for the unreachable one.
- **Everything unrecognized is reported** (`.md`, `.png` too; no suppression list), except recorded decisions: `ignoredSourcePatterns` matches and `excludePatterns` rejections (`src/types.d.ts`).
## How It Works
The script validates `resources/test-coverage-conventions.json` and any `testCoverageAudit` override against the bundled JSON Schema, then runs **Fallback Procedure** steps 2–6 (the algorithm). Additionally:
- The **itself a test** check is a separate glob check (`{stem}` opened to `*`), apart from `expandTestPatterns`, which pairing shares.
- Order is contractual: `excludePaths` first, then test classification, then `ignoredSourcePatterns` (sources only).
- The glob-candidate scan walks to depth 8, skipping `node_modules`, `.git`, `dist`, `build`, once per language.
## Pattern Substitution
| Token | Meaning | Example for `src/lib/foo.ts` |
|-------|---------|------------------------------|
| `{stem}` | filename without extension | `foo` |
| `{dir}` | relative directory of source file | `src/lib` |
`{dir}/__tests__/{stem}.ts` → `src/lib/__tests__/foo.ts`. A pattern omitting `{dir}` is anchored at the repository root.
## Pairing Scope
A language entry may declare `pairingScope` to set pairing granularity.
| Value | Meaning |
|---|---|
| `file` (default, incl. key absent) | Pairs only if a test matching its own expanded `testPatterns` exists. |
| `directory` | Pairs if **any** file matching the language's test shape exists in its own directory. |
`directory` serves one-test-file-per-package idioms: Go requires only the `_test.go` suffix, so `internal/http/handlers_test.go` conventionally exercises `routes.go` and `middleware.go` too, which no `testPatterns` entry can express (`{stem}` comes from the source).
Coarser by design: one test file marks every source in its package paired, even untouched ones, bounded by the package (the `go test -cover` unit). Under `directory`, `expected`/`checked` lists the directory's test-shape globs. Only bundled `go` uses it.
## Excluding Paths
`excludePaths` is a top-level glob list of paths **not expected to have tests** (golden files, fixture trees, generated sources, scratch directories): a matching source is skipped before language detection, **neither counted nor reported**.
```json
"excludePaths": ["golden/**", "**/__fixtures__/**", "generated/**"]
```
**Per-language pairing is untouched** for non-matching sources.
| Key | Says |
|---|---|
| `excludePaths` (top-level) | this **path** is not expected to be tested, whatever language claims it |
| `excludePatterns` (per language) | this file is not a source **of that language**: a `.d.ts`, a generated `.pb.go`, a test file |
| `ignoredSourcePatterns` (top-level) | this file is structurally untestable anywhere: a barrel `index.ts`, a migration |
A project's override list is **concatenated** with the bundled one.
### Skip lists and test classification
Both govern **sources**; on test files:
| List | Effect on a test file |
|---|---|
| `ignoredSourcePatterns` | None: never stops classification. A test under `tests/**` or `**/dist/**` is still tallied as flow or contract, and its `@covers` / `@flow` / `@subject` tags read. |
| `excludePaths` | Skips it: the only rule that skips a test file; each is listed in `diagnostics.skippedTestFiles`. |
`**/vendor/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**` ship in `ignoredSourcePatterns`: their sources are skipped, test files under them classified. To skip those tests, add the paths to `excludePaths`.
### Worked case: a Ruby gem entry file
Gem entry file `lib/<gemname>.rb` is pure `require` wiring; bundled `ruby` does not exclude it (`lib/*.rb` would drop real lib-root sources), so declare per project:
```json
"testCoverageAudit": {
  "excludePaths": ["lib/ruby_spriter.rb"]
}
```
## Test Classes
A language entry may declare `classes`: the test kinds it recognises and how each pairs.
| Class | `pairing` | How it pairs |
|---|---|---|
| `module` | `stem` | Filename-stem matching against the language's `testPatterns`. |
| `flow` | `annotation` | Spec declares coverage in a leading-comment tag. Filename irrelevant; `locations` globs say where such specs live but never pair one alone. |
| `contract` | `declared-subject` | Test names its subject with `@subject` in its leading comment block, or matches one of the class's `exempt` globs. |
```json
"classes": {
  "module": { "pairing": "stem" },
  "flow": { "pairing": "annotation", "locations": ["e2e/**", "tests/flows/**"] },
  "contract": { "pairing": "declared-subject", "exempt": ["**/fixtures/**"] }
}
```
- `classes` is optional. A language declaring none is module-only, so an `additionalLanguages` project language may omit it.
- Every bundled entry declares `classes`: a classless language reports `flow: 0` even if never asked.
- Where an ecosystem has no convention separating end-to-end from integration tests, the entry declares `flow.locations: []` with a `_note` naming what is undecided (e.g. `rust`).
**Tags are read from the leading comment block only** (both annotation grammars below). It runs from the top of the file to the first line that is neither blank nor comment, to the close of a `/* */` comment, or to a blank line once the block has started. A later tag string is prose (fixture, comment inside a test case) and never classifies or pairs anything.
## Flow Annotation Grammar
Top-level `flowAnnotation` defines the tags a flow spec uses in its leading comment block to declare coverage (same tags in every language).
| Tag | Value | Repeatable |
|---|---|---|
| `@covers` | an issue or acceptance-criterion reference | yes |
| `@flow` | a stable journey name | no |
```js
/**
 * @covers #1114
 * @covers #1115
 * @flow fork-keyboard
 */
```
## Flow Annotation Reader
Tags are read from each spec in a `classes.flow` location, pairing the spec to what they name.
| Outcome | Where it appears |
|---|---|
| At least one recognised tag | `classes.flow.declared`, `{ file, covers[], flow }` in `classes.flow.declarations`. **Every `@covers` is recorded.** |
| No recognised tag | `classes.flow.undeclared`, `{ file, hint }` in `classes.flow.undeclaredSpecs`; hint names the tags to add. |
| A recognised tag with no value | `diagnostics.malformedAnnotations` as `{ file, text }`. |
- **An undeclared flow spec is not a module orphan:** orphan = "this source has no test"; undeclared = "this test does not say what it covers".
- **A malformed tag is reported, never thrown:** the audit completes and well-formed tags beside it still read. Unrecognised `@tag`s are ignored prose.
- **Pairing is filename-independent:** renaming an annotated spec to match a source stem keeps it a flow spec and adds nothing to `classes.module`.
## Contract Annotation Grammar
Top-level `contractAnnotation` defines the one tag a contract test uses in its leading comment block to declare what it asserts against.
| Tag | Value | Repeatable |
|---|---|---|
| `@subject` | `path-or-name` | yes |
`@subject` names what the test asserts against **when that subject is not a source file the test stem pairs with**: schema, metadata registry, generated artifact, document. Bundled-only; a project cannot rename it.
```js
/**
 * @subject .claude/metadata/review-criteria.json
 * @subject .claude/metadata/review-mode-criteria.json
 */
```
## Contract Annotation Reader
`@subject` is read from every test file in a language declaring `classes.contract`; declaring one makes it a contract test. For `flow`, location decides the class and the annotation is read afterwards; for `contract`, the declaration decides.
| Case | Result |
|---|---|
| The test sits in a `classes.flow` location **and** declares a subject | **flow**: locations narrow first. |
| The test declares a subject **and** stem-pairs with a source | **contract** for the test; its stem-mate source **stays paired** under `module`. The reported declaration keeps the double count visible. |
| Outcome | Where it appears |
|---|---|
| At least one `@subject` | `classes.contract.byTag`, with `{ file, subjects[] }` in `classes.contract.declarations` |
| Matches an `exempt` glob, no tag | `classes.contract.byExempt` |
| Either of the above | `classes.contract.declared`, the **total** |
| A path-shaped `@subject` naming something absent | `classes.contract.missingSubjects` as `{ file, subject }` |
| `@subject` with no value | `diagnostics.malformedAnnotations` as `{ file, text }` |
**A subject is checked against the tree only when path-shaped** (contains a separator or ends in an extension), resolved relative to the project root. Anything else is a name ("the release manifest contract"), never checked. A missing subject is reported and the run completes.
## Adding a Language
Edit `resources/test-coverage-conventions.json` and add an entry under `languages`:
```json
"kotlin": {
  "sourceExtensions": [".kt"],
  "testPatterns": [
    "{dir}/{stem}Test.kt",
    "**/src/test/kotlin/**/{stem}Test.kt"
  ]
}
```
Required: `sourceExtensions` (each starting with `.`), `testPatterns` (at least one). Optional: `excludePatterns`, `inlineTests`, `pairingScope`, `classes`. No script edit. A bundled entry also declares `classes` (see **Test Classes**) and lists its test shapes in `excludePatterns`, so tests are never counted as sources.
## Project Override
Optional `testCoverageAudit` block in `framework-config.json` at the project root:
```json
{
  "testCoverageAudit": {
    "additionalLanguages": {
      "myDsl": {
        "sourceExtensions": [".mydsl"],
        "testPatterns": ["spec/{stem}.spec.mydsl"]
      }
    },
    "ignoredSourcePatterns": ["**/legacy/**"],
    "minTestCoverageRatio": 0.8
  }
}
```
| Field | Behavior |
|-------|----------|
| `additionalLanguages` | Merged into bundled `languages`. A bundled key **replaces that entry wholesale**: restate every wanted pattern. |
| `additionalLanguages`, extension collision | A project entry is consulted **before** any bundled entry claiming the same extension: a new key declaring `.js` takes effect without touching bundled `javascript`. |
| `ignoredSourcePatterns` | Concatenated with bundled patterns. |
| `excludePaths` | Concatenated with bundled patterns. See **Excluding Paths**. |
| `minTestCoverageRatio` | Reported in output for downstream callers; not enforced by the audit. |
The override is optional and validated leniently: no field is required.
### Worked example: sources under a dot-directory
A **dot-directory** source root with a test root that does **not** mirror the source path, e.g. code under `.claude/project-scripts/`, tests in `tests/project-scripts/`:
```json
{
  "testCoverageAudit": {
    "additionalLanguages": {
      "projectScripts": {
        "sourceExtensions": [".js"],
        "testPatterns": ["tests/project-scripts/{stem}.test.js"]
      }
    }
  }
}
```
- **Test root is fixed, not derived from `{dir}`:** `.claude/project-scripts/foo.js` is expected at `tests/project-scripts/foo.test.js`.
- `{stem}` / `{dir}` substitute in override `testPatterns` as in bundled ones (**Pattern Substitution**).
- Bundled `javascript` already claims `.js`; project entries come first, so `projectScripts` wins every `.js` file.
Override when the test root is where bundled patterns do not go, or to pin pairing to one root; bundled `javascript` already matches `tests/**/{stem}.test.js`.
### Which entry claims a file
The **first** entry claiming the file's extension wins; override entries come before bundled ones.
- **Extending a bundled language needs no replacement:** a new key declaring the same extension works.
- **An unreachable entry is reported:** one whose every extension is claimed ahead of it appears in `diagnostics.unreachableLanguageEntries` as `{ name, shadowedBy }`. Keeping even one unclaimed extension makes it reachable (not reported).
- **Resolved order:** run with `--config-only`.
## Interpreting Warnings
A `missingTests[]` entry is **not a failure**: judge whether the source is intentionally untested (config, types, glue, generated code) or a test is missing.
- Add a test at an `expected` path.
- Structurally untestable file (a `*.config.ts`) → add a glob to `ignoredSourcePatterns` in the project override.
- Whole path not expected to have tests (legacy code, fixtures) → add to `excludePaths` in the project override; test files under it are skipped too.
- An `undetermined[]` entry → the patterns cannot express the layout; add an `additionalLanguages` entry with the project's test root.
## Integration with `tdd-process`
`tdd-process` invokes this skill from the refactor phase as a `required[]` checklist item, surfacing `missingTests[]` warnings inline; if not installed, it skips the item with a one-line notice. It knows only this skill's name and invocation path.
## Limitations
- File-pairing only: no line, branch, or statement coverage.
- Only **newly added** files since `<sha>`; modifications to existing files are out of scope.
- Minimal globs (`*`, `**`, literal); no brace expansion or character classes.
## Reference Files
- [Convention Decisions and Change History](resources/convention-decisions.md) — read when changing bundled conventions, explaining why a pattern is or is not covered (Java `IT`, Go mocks, GDScript GUT and gdUnit4 shapes, C# layouts), or when `coverage` changed across a version.
