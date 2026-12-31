---
name: diff-review
description: Lightweight, unanchored per-diff code review against an issue's acceptance criteria and the project charter, emitting machine-readable findings
type: injector
disable-model-invocation: true
user-invocable: false
defaultSkill: true
version: "1.9.0"
frameworkCompatibility: ">=0.108.0"
lastUpdated: "2026-12-30"
license: Complete terms in LICENSE.txt
category: code-quality
relevantTechStack: [code-review, git, json-schema]
copyright: "Rubrical Works (c) 2026"
---

# Diff Review

Injector skill carrying `review-criteria.json` and `output-schema.json` — the contract for a **lightweight, unanchored, per-diff code review** performed by a read-only reviewer Agent that a framework command spawns. The reviewer reads one commit range, judges it against the issue's acceptance criteria and the project charter, and returns a findings document a script can act on without reading prose.

Primary consumer: the Merge-Back Review Gate (Tier 3) of concurrent `/work --nonstop`, which reviews each member's worktree branch before it is merged back onto the shared tracker branch. The skill is the last independent read before code lands.

## What This Skill Provides

| File | Purpose |
|------|---------|
| `review-criteria.json` | The criteria the reviewer evaluates — id, severity, what to check, what counts as evidence — plus the read budget, the verdict rule and the opt-in extension |
| `review-criteria-schema.json` | JSON Schema (draft-07) that `review-criteria.json` validates against. The criteria file's own `$schema` names the draft-07 meta-schema, as draft-07 requires of that keyword; this companion is named here and by its `$id`, not through `$schema` |
| `output-schema.json` | JSON Schema (draft-07) for the findings document the reviewer returns |
| `resources/HOWTO.md` | Worked example: a reviewer prompt, the resulting findings document, and wiring for non-IDPF projects |

## Input Contract

The reviewer receives exactly these inputs:

| Input | Form | Why |
|-------|------|-----|
| Commit range | `<base>..<branch>`, e.g. `skills/0.23.0..work/375` | The only code under review: the branch's commits since its merge base with `<base>`. Nothing outside that set is judged — see Read Budget for why `git diff` is run with three dots |
| Issue number and its acceptance criteria | `#N` plus the AC checklist text, and the issue's `Files to modify:` declaration when one exists | Every hunk is mapped against these |
| Charter path | `CHARTER.md` (or the project's equivalent) | Tech stack, conventions and declared spelling policy |
| Domain ids | Optional list, e.g. `security`, `accessibility` | Narrows which extension checks apply; absent means core criteria only |
| Design decision records | Paths listed in the brief (the reviewer's prompt), when any: the records that name a changed file | A behavior a record deliberately chose is not a defect |

**Explicitly not inputs — the read is unanchored.** The implementer's summary is never an input, and neither is the implementing agent's report, any prior verdict, or any statement of what the diff is "supposed" to do beyond the acceptance criteria themselves. Commit messages are read only to check `Refs #N`; their descriptions are not trusted as evidence of what the code does. A reviewer handed the implementer's account tends to confirm it; withholding it is what makes the second read independent. The one exception is the design decision records listed in the brief: each says what the code is meant to do, and is read all the same.

**Design decision records.** Read every design decision record the brief lists before judging the diff. A behavior a record deliberately chose is not a defect: report it as `pass` under the criterion that would have raised it, with evidence citing the record. This agrees with `findingsPolicy.describedDefect`, since the evidence says why the code is correct. A record added or edited within the reviewed range excuses nothing in that range, so a change cannot excuse its own defect: judge the behavior as if that record did not exist.

## Read Budget

What makes this review lightweight is a **count-first** read, the same pattern the framework's prior-art sweep uses:

1. **Count before reading.** Run `git diff --numstat <base>...<branch>` to list every changed file with its added and removed line counts, and `git log --oneline <base>..<branch>` to list the commits. Record the file list, the per-file counts and the totals in the findings document's `budget` block before any hunk is read. The dot counts differ on purpose: for `git log`, `A..B` is the commit range `^A B`; for `git diff`, `A..B` compares the two endpoints and `A...B` compares from their merge base, so only the three-dot form confines the diff to the branch's own commits once `<base>` has moved on. Every `git diff` the reviewer runs uses three dots; `git log` keeps two. A numstat row of `-` `-` is a binary file: list it in `budget.binaryFiles[]` by path, count it as 0 lines in the totals and treat it as changed but unreadable. Never invent a line count for it and never drop it — a binary file in the range is itself something the `scope-declared` check must see.
2. **Read within caps, with function context.** Read the hunks with `git diff -W <base>...<branch>` — `-W` is git's built-in `--function-context`, which widens each hunk to its whole enclosing function, and the three dots keep the merge-base form. A defect that lives between new code and the unchanged code of the same function — a value the unchanged lines set, a cleanup or a warning they owe — is invisible from the hunk alone. When the caller confines the review to named commits rather than a branch range, run `git show -W <sha>` for each named commit instead. The caps come from `review-criteria.json` → `budget`: `filesReadInFull` (default 20) and `diffLinesReadInFull` (default 2600), counted in function-context lines — record that basis as `budget.lineCountBasis: "function-context"` in the findings document (`"mixed"` or `"hunk-only"` when the range holds files with no enclosing function, below), so `diffLinesRead` and each `countedNotRead` line count are never mistaken for hunk-only counts. The caller may override either. Read files in `budget.readOrder`: files the issue declares in `Files to modify:` first, then test files, then the remaining files by diff size ascending, so the files most likely to decide the verdict are read while budget remains.

   **A file with no enclosing function is read hunk-only.** In a data, configuration or prose format — JSON, YAML, TOML, Markdown, plain text, CSV, a lock file — there is no function for `-W` to widen to, so `-W` widens each hunk to the whole file. Read such a file with `git diff <base>...<branch> -- <path>` (or `git show <sha> -- <path>`), without `-W`, and count it against `diffLinesReadInFull` at its hunk lines: the lines of its hunks as `git diff` prints them, context included, the basis the 1500 hunk-only default was set against. Its widening is then never read and never counted, so it alone cannot push a range into `countedNotRead`. A source file keeps `-W` even where a hunk falls outside any function, such as a top-level constant.

   **The basis names the mix.** Set `budget.lineCountBasis` from the files in the range: `"function-context"` when every file was read with `-W`, `"hunk-only"` when every file has no enclosing function and was read without it, and `"mixed"` when the range holds both kinds — a source file's count is then in function-context lines and the other files' counts in hunk lines, which the rule above decides by file format.
3. **Search the same file for callers.** For each changed function, search its own file for the function's callers — a search, not a full-file read, as `state-composition` already does for other writers — and judge the change against those call sites: a changed return shape, a newly thrown error, a dropped side effect or a new precondition is a defect where an unchanged caller in that file still relies on the old behavior. Cite the call site's file and line in the finding.
4. **Report what was not read.** A file not read in full because a cap was reached is listed in `budget.countedNotRead[]` with its path and line count. Counted-not-read files are never silently dropped or omitted: the count is itself evidence, and the verdict rule below caps a review that could not read everything at `warn`.

Every criterion is still evaluated against what was read; the `budget` block tells the consumer how complete the read was.

**The line cap is re-derived for function-context reads** — `diffLinesReadInFull` moves from 1500 to 2600 because the 1500 default was set against hunk-only lines, and reading each hunk with its enclosing function widens the same change by about 1.7× (measured on a JavaScript commit: 152 hunk lines became 263 function-context lines). 1500 × 1.7 is 2550, rounded up to 2600 so that a range the hunk-only read covered in full does not land in `countedNotRead`, and cap its verdict at `warn`, from the widening alone. `filesReadInFull` stays 20: function context widens each file's read, not the number of files. The 1.7× rests on the hunk-only rule for files with no enclosing function: a JSON, YAML or Markdown file has no function for `-W` to stop at, so its widening is the whole file and no single factor bounds it, which is why such a file is read hunk-only and counted at its hunk lines rather than measured against 2600 at a widened size — the 1.7× then applies to source files alone, as it was measured.

**The correctness criteria leave the caps unchanged** — `filesReadInFull` and `diffLinesReadInFull` are not raised for them — because they judge the same function-context hunks the read already covers: they add evaluation per hunk, not lines read. Where `state-composition` needs to know who else writes a structure, the reviewer searches the repository for that structure's name rather than reading further files in full, so the lookup costs a search, not budget.

## Criteria

Re-read `review-criteria.json` from disk and evaluate **every** entry in `criteria[]` — the reviewer cannot skip one. Each criterion carries an `id`, a `severity` (`fail` or `warn`), a `check` describing what to look for and an `evidence` line describing what a finding must cite. The core set covers: every hunk maps to an acceptance criterion or is flagged unrelated; no files outside the declared scope; tests present for new behavior; tests authentic (judged by the framework's `/bad-test-review` criteria, which this skill points at rather than restates); charter conventions honored; obvious security faults; every commit in range carries `Refs #N`; the declared spelling policy honored; no debugging leftovers.

More criteria ask whether the changed logic is **correct**, the class of defect a scope-and-tests read misses:

- `error-path-outcome` (fail) — a changed catch, error branch or early return reports success, discards a returned failure, exits 0 on failure, or drops a warning it promised; or a changed or added path leaves a throw or rejection unhandled, a missing handler included.
- `edge-input` (warn) — changed parsing or matching mishandles CRLF, git-quoted paths, `null`, empty or non-array values, or matches a substring where a whole word is meant; the evidence names what produces the input.
- `path-containment` (fail) — a path built from external input (a manifest, a config file, renderer or CLI arguments) is used without a check that it stays inside its root.
- `state-composition` (warn) — a write replaces a whole structure that another feature or an earlier step also writes, instead of merging into it.
- `external-contract` (warn) — a call to an external CLI or API relies on flags, output shape or a platform executable name (`npm` versus `npm.cmd`) that nothing in the range shows was checked.
- `cross-site-inconsistency` (warn) — a change made in one place leaves a counterpart on the old behavior: a sibling branch, the reader of a changed writer, the repair of a changed detection, another call site, or a value hard-coded where it is read from configuration elsewhere.
- `partial-failure-and-race` (warn) — a multi-step change can stop halfway or interleave: a replace before its replacement succeeds with no rollback, a non-atomic multi-step write, a check-then-act on shared state, a stale async response overwriting a newer one, or an operation that can overlap itself.
- `time-bound` (warn) — a process spawn, network call or file-system walk in a time-limited context (a hook, startup, a request or IPC handler) has no timeout, or one longer than the caller's own budget.

`resources/HOWTO.md` § Correctness Criteria Examples has a short diff and the resulting finding for each.

**Emit at least one finding per criterion.** A criterion with no violation emits one `pass` finding so the consumer can see it was evaluated; each violation emits its own `warn` or `fail` finding at the criterion's severity, naming the file and line.

## Output Contract

The reviewer's final message is **one JSON document and nothing else**, valid against `output-schema.json`:

- `issue`, `range`, `budget` — what was reviewed and how completely.
- `findings[]` — one entry per finding: `criterion` id, `file`, `line` (null when the finding is not line-anchored, such as a commit message), `status` of `pass` / `warn` / `fail`, and `evidence` quoting or locating what was seen. Same shape as the framework's `findings-schema.json` entries so review tooling can read both. A finding whose evidence describes a defect is `warn` or `fail`, never `pass`; a `pass` finding's evidence says why the code is correct (`review-criteria.json` → `findingsPolicy.describedDefect`).
- `preExisting` / `outsideScope` — optional booleans on a finding, set when the defect predates the range or lies outside the acceptance criteria, so a consumer can file it rather than fix it. A flag never turns a defect into a `pass`: the finding keeps the criterion's severity.
- `impact` — optional on a finding: `low`, `normal` or `high`, defined below.
- `title` — optional on a `warn` or `fail` finding: one plain-language sentence a consumer can file the finding under as an issue title, defined below.
- `sites` — optional on a finding: the other places the finding is about, an array of `{ file, line }` entries (repository-relative path, line in the post-change file). Fill it on a `cross-site-inconsistency` finding with every other site the finding is about, leaving out the finding's own `file` and `line`, so a consumer reads them as data rather than out of `evidence`. Absent means unspecified, and it never changes the finding's `status` or the `verdict`.
- `verdict` — **exactly one** of `pass`, `warn`, `fail`, derived by `review-criteria.json` → `verdict`: any `fail` finding → `fail`; otherwise any `warn` finding or a non-empty `countedNotRead[]` → `warn`; otherwise `pass`.

The gate acts on `verdict` and routes `findings[]` without reading prose. No recommendation text, no summary paragraph.

### Impact

`impact` is an optional judgment of what follows from a finding, so a consumer can tell a stale comment from a behavior defect raised under the same criterion. Absent means unspecified: documents written before the field, and consumers that ignore it, stay valid.

- `low` — no behavior change follows from the finding: comment or documentation text, wording, naming. Also `low`: a behavior defect that depends on an input, when the finding names no source for that input (below; security faults and destruction of a user's files excepted).
- `normal` — a behavior defect with a bounded effect: one path, one input class or one caller gets the wrong result, and nothing is lost or exposed.
- `high` — data loss, a security fault, or a gate that passes when it should fail.

Assign it from what the finding's evidence describes, not from the criterion: impact is independent of `severity`, so a `fail` finding can be `low` (a commit missing `Refs #N`) and a `warn` finding can be `high` (a `partial-failure-and-race` that can delete a user's file). Per criterion, as a starting point:

- `spelling-policy`, `commit-refs` and `charter-conventions` findings on wording or naming are `low`; so is any finding, under any criterion, whose evidence is comment or documentation text only.
- `security-obvious` and `path-containment` findings are `high`; so is an `error-path-outcome` finding that reports success, or exits 0, on a failure a gate or caller acts on.
- The remaining criteria default to `normal` and move to `high` when the evidence shows data loss, an exposed secret or a gate passing when it should fail.

**A defect that depends on an input names its source.** When a defect shows only on a particular input, the finding's evidence names what produces that input: a real file, a documented format or a tool's documented output. A finding that names no source for that input is `low`. This overrides every starting point above and the definition of `high`: a gate that would pass when it should fail and an `error-path-outcome` success-on-failure are `low` too. Only security faults and destruction of a user's files stay `high`. An item a parser fails to read is not destruction, since the item is still where it was, so neither that exception nor the data loss in `high` takes it.

Set `impact` on `warn` and `fail` findings; leave it off `pass` findings. It never changes the finding's `status` or the `verdict` — the verdict rule above reads `status` alone.

Example — a comment left describing the old behavior, raised under a behavior criterion but with no behavior change:

```json
{
  "criterion": "cross-site-inconsistency",
  "file": "src/config.js",
  "line": 12,
  "status": "warn",
  "evidence": "The comment above loadConfig still reads \"returns null when the file is missing\"; the changed body at src/config.js:14 now returns {}. Only the comment is stale: every caller in the range already handles {}.",
  "impact": "low",
  "sites": [{ "file": "src/config.js", "line": 14 }]
}
```

### Title

`title` is an optional sentence the reviewer writes for a `warn` or `fail` finding, so a consumer that files the finding as an issue has a title that reads right at creation instead of one built from the criterion phrase and a clipped first sentence of `evidence`. The reviewer has just worked out the consequence; every later step sees only the evidence. The rule is `review-criteria.json` → `findingsPolicy.title`:

- One sentence stating the wrong behavior and the condition under which it happens, from the caller's or user's side, naming the component.
- No line numbers, commit hashes, code fragments or criterion phrase: those stay in `evidence`, `file` and `line`. The file may follow in parentheses.
- About 90 characters. `output-schema.json` rejects a title over 120; a longer title is rewritten, never clipped.

It is optional: documents written before the field, and findings without one, stay valid, and a consumer falls back to its own construction. A `pass` finding carrying a `title` is invalid, since there is nothing to file. Like `impact`, it never changes the finding's `status` or the `verdict`.

Example — the `cross-site-inconsistency` finding a reviewer would otherwise leave to be titled from its evidence:

```json
{
  "criterion": "cross-site-inconsistency",
  "file": "src/config/store.js",
  "line": 5,
  "status": "warn",
  "evidence": "src/config/store.js:5 now writes cfg.review.mode, but its reader loadReviewMode at src/config/store.js:12 still reads cfg.reviewMode.",
  "title": "Saved review mode is never read back, so the default always applies (store.js)",
  "sites": [{ "file": "src/config/store.js", "line": 12 }]
}
```

### Pre-write Self-check

This check is mandatory: before writing the findings document, the reviewer must run it, and a document written without it can fail validation and be rejected by the consumer.

1. **Count every title.** For every `warn` and `fail` finding that carries a `title`, count its characters against `output-schema.json` → `findings[].title.maxLength`, today 120 characters.
2. **Rewrite, never clip.** A title over the limit is rewritten as a shorter sentence that still states the wrong behavior, its condition and the component — never clipped, never ended with an ellipsis. Aim for about 90 characters so the rewrite fits with room to spare.
3. **Check the rest of the document.** Confirm the whole document is valid against `output-schema.json`: the required fields present, every `status` and `verdict` one of the allowed values, no `title` on a `pass` finding, and the `verdict` derived by the rule above.

Only then write the document.

## Optional Extension: anti-pattern-analysis

Not loaded by default. When the caller names the `anti-patterns` domain id, read the checklist at `review-criteria.json` → `extensions.anti-pattern-analysis.path` (the installed `anti-pattern-analysis` skill's `resources/code-review-checklist.md`) and emit any matches as findings whose `criterion` carries that extension's `criterionPrefix`. Skip with a one-line `pass` finding naming the extension when the skill is not installed.

## How IDPF Projects Use This

A framework command builds the reviewer prompt from `resources/HOWTO.md`'s template, spawns a read-only Agent with it, and parses the returned JSON. The Agent reads `.claude/skills/diff-review/review-criteria.json` from disk at review time; the command validates the document against `.claude/skills/diff-review/output-schema.json` before acting on the verdict.

## Requires

IDPF Praxis framework for automatic consumption. Without the framework, wire the skill by hand per `resources/HOWTO.md`.
