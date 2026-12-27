---
name: engage-exocortex
description: Explores a coding, algorithm or architecture problem by fanning out into N independent solution paths in parallel subagents and synthesizing one recommendation from their structured reports, with JSON-driven deterministic path selection. Use when a problem has several plausible data structures, algorithms or architectures, when the trade-offs are not obvious, or when the user asks to explore, compare or think through approaches.
effort: high
type: invokable
version: "2.1.0"
frameworkCompatibility: ">=0.80.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: analysis
relevantTechStack: [algorithms, data-structures, parallel-exploration, json-schema]
sharedScripts: [match-signals.js, match-signals-input-schema.json]
argument-hint: "[--paths N] [--no-proposal] [--proposal] [--confirm-keywords] [--skip-ops-scoring] [--no-execution]"
copyright: "Rubrical Works (c) 2026"
---
# Engage Exocortex — Parallel Solution Explorer
**Fan out into N independent solution paths in parallel**, then synthesize the best answer from structured subagent reports.
Reference data is schema-validated JSON in `resources/`. Load only entries matched to the problem's signals, never the full corpus.
**Paths.** `scripts/…` and `resources/…` are relative to the skill directory (holds this `SKILL.md`; `<skill-dir>` in commands), not the working directory (the user's project). Resolve it once for every command and read.
## Runtime Requirements
**No-Runtime Fallback Pattern** (see `SKILL-DEVELOPMENT-GUIDE.md`). Preflight picks the path once:
| Path | Requires | Does |
|---|---|---|
| **Primary (default)** | Node.js 24+ on `PATH`; `ajv` optional | `scripts/match-signals.js` and `scripts/load-entries.js`: deterministic, sub-second; input schema-validated when `ajv` resolves |
| **Fallback** | None (Claude inline) | Matches and loads by hand (see **Known fallback limitations**) |
Both produce the same JSON shape (`{ok, confidence, matchedSignals, unmatchedKeywords, scores, paths}`).
### Preflight (runs before any workflow step)
Before parsing, keyword extraction, matching or dispatch, run:
```bash
node --version
```
1. **Node.js 24+ and `ajv` importable (`node -e "require('ajv')"`)** → primary path with input validation; each script envelope carries `"validation": "passed"`.
2. **Node.js 24+ but `ajv` missing** → **do not halt.** Primary path runs without input validation: each script emits one stderr line naming the missing module, sets `"validation": "unavailable"` in its envelope, and exits `0`. Tell the user: *"This skill validates script inputs against bundled JSON Schemas using `ajv`, which is not resolvable here. The scripts still run and their output is still usable, but it is unvalidated, and every envelope says so (`"validation": "unavailable"`). Install `ajv` (`npm install ajv` in the skill directory or globally) to turn validation on."* Then proceed, reading script output a little more carefully.
3. **Node unavailable or older than 24** → both are `runtime: "none"`. Tell the user, in this order: *"engage-exocortex matches problem-domain keywords to algorithm and architecture routing signals, aggregates weighted scores across paradigms, structures and strategies, and selects N path candidates. The Node scripts are the primary path. Without Node.js 24+, Claude performs the same matching inline, at a higher token cost and without input validation. Or install Node.js 24+ from https://nodejs.org/ for the deterministic primary path."* For an older Node, name the version found. Then run the Fallback Procedure.
Preflight returns `{ runtime: "node" | "none", reason: string, ajv: boolean }` for later steps.
### Fallback Procedure
For preflight `none`; replaces the two script calls.
#### Inline replacement for `match-signals.js`
1. **Read the signals catalog** `<skill-dir>/resources/cross-references.json`. Its `signals` array entries have `id`, `keywords[]`, `paradigms[{id, weight}]`, `structures[{id, weight}]`, `strategies[{id, weight}]`.
2. **Normalize user keywords:** lowercase, trim, hyphens and underscores → single spaces, collapse multiple spaces.
3. **Match each signal**, normalizing its keywords the same way. Per user keyword, take the best relevance against any of the signal's keywords (highest tier wins):
   - **1.0** — exact normalized-string match.
   - **0.7** — word-boundary match: the shorter string appears as a whole-word substring of the longer.
   - **0.3** — substring overlap: the shorter string is ≥ 4 characters and is contained in the longer. Also 0.3 when a light suffix-strip (drop `s`, `es`, `ing`, `ed`, `al`, `ly`, leaving ≥ 4 characters) makes both stems align on a whole-word match.
   - **0** otherwise.
   Signal relevance = maximum tier across its keywords. Record each user keyword scoring above 0 in that signal's `matchedKeywords`.
4. **No match** (no signal above 0): emit `ok: false, matchedSignals: [], message: "No matching paradigms found for the given problem characteristics."` and go to adaptive mode (Step 1c).
5. **Aggregate:** across matched signals, sum each `paradigms[i].weight` into a paradigm-score map keyed by `id`; same for structures and strategies. Sort each descending.
6. **Select top-N paths:** for each of N, take the highest-scoring unused paradigm, paired with the best-unused structure and best-unused strategy (least-used first on ties).
7. **Confidence:** mean of the per-signal relevance scores.
8. **Emit** `{ok, confidence, matchedSignals: [{id, matchedKeywords, relevance}], unmatchedKeywords, scores: {paradigms, structures, strategies}, paths: [{paradigm, paradigmScore, structure, structureScore, strategy, strategyScore}]}`.
#### Inline replacement for `load-entries.js`
For each selected id, read its resource file (`resources/paradigms.json` → key `paradigms`, `resources/structures.json` → key `families`, `resources/strategies.json` → key `strategies`) and keep only the entry whose `id` matches. Record unknown ids. Keep combined loaded content under 10K tokens.
### Known fallback limitations
Equivalent in structure, not identical:
- **No input schema validation:** keywords and path counts are not checked against the input schemas in `scripts/`.
- **Ties may drift:** the script breaks score ties by iteration order; an inline choice may differ. Same selected set unless a tie spans the N boundary.
- **Precision:** the script rounds to three decimals; treat unrounded inline floats as equivalent.
- **Token cost:** the inline path reads the full catalog into context, roughly 20–100× the tokens of a script call.
## Options
| Flag | Description | Default |
|------|-------------|---------|
| `--paths N` | Parallel paths to explore: 2–4 recommended (script accepts 2–6) | 3 |
| `--no-proposal` | Skip writing the proposal document | *(see Step 5)* |
| `--proposal` | Force-write the proposal document | *(see Step 5)* |
| `--confirm-keywords` | Run the Step 1 keyword confirmation gate (opt-in) | *(off — gate skipped)* |
| `--skip-ops-scoring` | Skip operational scoring and the operational-graft check in Step 4 | *(scoring is on when Step 0 ran)* |
| `--no-execution` | Skip the execution phase (paper-design run) | *(default-on for algorithmic; architecture: default-off)* |
## Step 0 — Context Gathering (Optional)
**Skip for algorithmic-only problems** (competitive programming, data structure selection, pure algorithm design).
**Run for architecture/design problems**: the statement mentions any of architecture, design, infrastructure, testing, deployment, database, API, auth, cache, scale, microservice, pipeline, CI/CD, sandbox, migration, security.
**Read** `resources/skill-context-map.json` to choose skills to load for the detected keywords:
- **Maximum 3 skills** per invocation, highest keyword-match count first.
- Loading is **read-only**: skills inform path selection, not implementation.
- If `codebase-analysis` is relevant and a codebase is present, make it one of the 3.
Findings reach Step 1 as extra keywords and constraints (matcher inputs, never its algorithm). Whether Step 0 ran also sets defaults for Steps 3.5, 4 (operational scoring) and 5.
## Step 1 — Parse Problem and Extract Keywords
1. **Parse the problem**: core challenge, constraints, success criteria.
2. **Extract signal keywords** from the statement and any Step 0 context.
3. **Fix N**: the `--paths` value when given, otherwise 3.
### Keyword Confirmation Gate (Opt-in)
**Default (no `--confirm-keywords`):** skip the gate, go to Step 1b.
**With `--confirm-keywords`:** before any signal matching or subagent dispatch, confirm the restated problem (1–2 sentences) and extracted keywords with `AskUserQuestion`, offering to proceed, adjust the keywords, or rephrase the problem; repeat until the user confirms.
- Never confirm an empty keyword list: with none extracted, ask the user to rephrase with more specific terms.
- With one keyword, warn that sparse input limits exploration quality.
- If `AskUserQuestion` is unavailable, ask in text. The gate is never silently skipped when the flag is set.
### Step 1b — Match Signals
- **Primary path (preflight returned `node`):**
  ```bash
  node "<skill-dir>/scripts/match-signals.js" "keyword1" "keyword2" [...] --paths N
  ```
  Matches against `resources/cross-references.json`, aggregates weighted scores, returns the top N path candidates as JSON.
- **Fallback path (preflight returned `none`):** "Inline replacement for `match-signals.js`" above.
`ok: true` means matches were found. `scores` and `paths[]` feed Step 2.
### Selective Loading
Load **only the matched entries**:
- **Primary path:**
  ```bash
  node "<skill-dir>/scripts/load-entries.js" paradigm <id1> [id2] [...]
  node "<skill-dir>/scripts/load-entries.js" structure <id1> [id2] [...]
  node "<skill-dir>/scripts/load-entries.js" strategy <id1> [id2] [...]
  ```
- **Fallback path:** "Inline replacement for `load-entries.js`" above.
**Token budget:** each call reports its own `tokenEstimate` and warns only about that call. Sum the estimates yourself and keep the total under 10K tokens; load fewer entries when over. Report any `unknownIds` and continue without them.
### Step 1c — Classify Match Quality
Tell the user the tier in one line before path selection:
| Tier | Condition | Mode |
|------|-----------|------|
| **Strong** | 3+ matched signals with at least 2 distinct primary paradigms | Structured: Step 2 as written |
| **Weak** | 1–2 matched signals, or all signals share the same primary paradigm | Structured with adaptation |
| **None** | Zero matched signals (`ok: false`) | Adaptive mode |
#### Weak Match Path
1. **Use the matched signals as anchors** and reduce to **N=2**: keep the top two entries of `paths[]`. Do not re-run the matcher.
2. **Widen the briefs**: put the full problem statement in each and tell subagents they may leave the matched paradigm if the problem warrants it.
#### No Match Path — Adaptive Mode
Keep parallel paths, anti-overlap and subagent dispatch; define paths from design tensions instead of signals.
1. **Identify key tensions.** Find 2–4 fundamental design tensions or competing concerns, e.g. axis of decomposition (by domain vs. by category), composition (monolithic vs. layered vs. pipeline), aggregation (merge vs. dedup vs. scored synthesis). More tensions than paths is normal.
2. **Collapse M tensions into N path differentiators.** When M > N, do not silently drop or arbitrarily merge tensions:
   1. **Rank by solution divergence:** a tension whose resolutions lead to different architectures outranks one with incremental variations.
   2. **Combine interdependent tensions:** when resolving A narrows B, treat them as one dimension; splitting them across paths yields paths that converge architecturally.
   3. **Map the top N as primary differentiators:** each path is named and briefed around one. Remaining tensions are secondary: each path resolves them in its `tradeoffs`.
   4. **Check the primaries:** no two paths share a primary resolution; if two do, re-rank and re-map.
   **Example (4 tensions → 3 paths),** parallel code review: T1 axis granularity (per-domain vs. composite); T2 determinism source (config files vs. signal matching); T3 aggregation (concat vs. dedup vs. scored synthesis); T4 file distribution (per-axis files vs. shared pool). Rank: T1, T3, T2, T4. T1 and T4 are interdependent (fine per-domain axes pair with per-axis files): combine as "decomposition resolution". Primaries (N=3): A "fine per-domain decomposition" (T1+T4), B "scored synthesis aggregation" (T3), C "config-driven determinism" (T2). Three distinct dimensions: pass.
3. **Define each path** with `tensionResolution` (its side of each key tension), `keyIdea` (one sentence) and `tradeoffs`.
4. **Verify anti-overlap:** no two paths share the same resolution on all tensions.
5. **Brief subagents with tension framing**: full problem context, the path's tension resolution, key idea and trade-offs, and latitude to explore within that framing. Fill the template's approach slots with the tension resolution; leave no required slot empty.
6. **Tell the user** before dispatching: *"Running in adaptive mode. Signal matching found no direct matches — I've identified {N} key design tensions and defined {N} distinct paths exploring different resolutions. Anti-overlap verified."*
## Step 2 — Determine N and Name Paths
**Strong and Weak tiers only.** In adaptive mode paths are already defined: go to Step 3.
### Adjusting N
N was fixed in Step 1 and passed to the matcher. Without an explicit `--paths`, adjust it once here:
| What the match shows | N |
|---|---|
| One clearly dominant paradigm, minor variations worth checking | 2 — keep the top two entries of `paths[]` |
| Multiple competing paradigms with real trade-offs | 3 (default) |
| Underspecified problem or unusual constraint combinations | 4 — re-run the matcher with `--paths 4` |
| Weak match tier | 2 (set in Step 1c) |
Never go below 2. Above 4 is rarely useful: prefer depth over breadth.
### Path naming
A path name encodes **both** the paradigm and the key structure or strategy, from the loaded entries.
```
✅ Good: "Min-heap greedy with lazy deletion"
✅ Good: "Bottom-up interval DP on sorted endpoints"
❌ Bad:  "Greedy approach"
❌ Bad:  "DP solution"
```
### Anti-overlap check
In this order, before any brief is written:
1. **Assign each path its `targetComplexity` and `invariantChoice`** (the two required brief slots; `resources/brief-template.json` describes them).
2. **Authoritative rule: no two paths share BOTH their `targetComplexity` AND their `invariantChoice`.** Different paradigm labels with the same complexity class and invariant are functionally identical.
3. **On a conflict, replace the lower-scoring path** with the next candidate in `scores` that differs in complexity class or invariant, and repeat the check.
The rules in `resources/cross-references.json` → `antiOverlapRules[]` on shared paradigm and structure, distinct primary paradigms, and identical (paradigm, structure, strategy) tuples are advisory; complexity class plus invariant decides.
## Step 3 — Spawn Subagents in Parallel
When execution is on, run the Step 3.5a adapter check before dispatch.
Spawn all N subagents **in one message** with the Agent tool. Pass no `model` parameter: subagents then follow Claude Code's own subagent model order (the parent session's model unless a subagent definition or `CLAUDE_CODE_SUBAGENT_MODEL` sets another). One model across paths keeps reports comparable.
### Brief generation (slot-filling)
**Read** `resources/brief-template.json` and fill every slot it defines for each path, following its `primaryAgentNotes`. The filled brief, with the template's `taskInstructions`, is the subagent's whole prompt.
### Report format
Subagents return a JSON report with the structure in `resources/report-template.json`. **Read** `resources/report-schema.json` and validate each report. For a malformed report: name the failed fields, exclude it from synthesis, and tell the user which path produced it.
**Conditional `implementation` validation.** When `--no-execution` is set or Step 0 ran, accept reports without `implementation`. Otherwise a missing or empty `implementation` is a violation: exclude that path from execution scoring and report the gap.
## Step 3.5 — Execution Phase
1. `--no-execution` always skips.
2. Otherwise: algorithmic problem (Step 0 skipped) is default-on; architecture problem (Step 0 ran) is default-off, because its implementations are sketches not meaningfully executable.
After the reports return:
1. **Read each report's `implementation`**: `language` and `code` (the runnable implementation as a string).
2. **Build the shared test set** per `resources/synthesis-config.json` → `executionConfig.sharedTestSetConstruction`: the edge cases in the problem statement, the union of every report's `edgeCases[]`, and 2–3 baseline cases.
3. **Run every candidate against every case**, exactly this way:
   - Write each candidate to its own file in a scratch directory outside the user's project. Never write candidate code into the project tree.
   - Append a driver that calls the candidate on each case and prints one JSON line per case: `{"case": <name>, "pass": true|false}`. Fix each case's expected output before running anything, from the problem statement or by working the case by hand; drop and report a case whose expected output cannot be established.
   - Run with the adapter for its language: `node <file>` for `javascript` and `typescript` (name a TypeScript file `.ts`; Node 24 strips the type annotations itself), `python3 <file>` for `python`.
   - Give each candidate a 10-second limit. A timeout, crash or unparseable output fails its remaining cases.
   - Install nothing. A candidate that needs a package the host lacks does not run.
4. **Record pass/fail per (candidate, case) cell** and feed it to the `executionScore` dimension in Step 4, using the bands in `synthesis-config.json` → `executionDimensions`.
A path whose language has no adapter is excluded from execution scoring and the gap recorded; architectural scoring still applies. When the phase is skipped, `executionScore` is omitted.
### Step 3.5a — Execution-phase preflight
Runs before Step 3 dispatches, when execution is on. Determine the target language (problem statement, Step 0's codebase context, or ask once), then check for its adapter. Adapters at minimum: Node 24+ for `javascript`/`typescript`, Python 3.x for `python`.
If no adapter is available, **do not halt**. Show this diagnostic (the scope-statement variant in `Construction/Design-Decisions/2026-04-26-no-runtime-fallback-pattern.md`), in this order, then continue with architectural-only scoring and record the gap:
1. **Deliverable** — "Execution-backed candidate scoring would run each subagent's implementation against the shared test set and surface concrete pass/fail data for the synthesis recommendation."
2. **Scope boundary** — "There is no honest reasoning-only fallback for execution scoring: re-reasoning is exactly the validation gap this phase exists to close. Without an adapter, this run uses architectural-only scoring."
3. **Install path** — "Install Node 24+ (https://nodejs.org/) for JavaScript/TypeScript problems, or Python 3.x for Python problems. Or pass `--no-execution` to choose architectural-only scoring up front."
When `--no-execution` is set or Step 0 ran, skip this preflight.
## Step 4 — Synthesis
With all N reports in, **read** `resources/synthesis-config.json` and follow its phases:
1. **Validate** — independently check each report's complexity claims and edge-case reasoning. Do not accept a claim because it is stated.
2. **Score** — rate each approach on the config's dimensions.
3. **Hybridize** — check whether the best parts of two approaches combine, before defaulting to one winner.
4. **Output** — the final recommendation. If two approaches are equivalent, say so and let the user choose.
### Operational scoring
The config's four `operationalDimensions` (Extensibility, Operational simplicity, User transparency, Cost predictability) complement the architectural dimensions.
1. `--skip-ops-scoring` always skips.
2. Otherwise: when Step 0 ran, all four are applied (default-on); when skipped they are not, as they rarely change the recommendation for a self-contained algorithm problem.
When operational scoring is on, the hybridize phase MUST ask the `operational-graft` question: *"Does Path A win on architecture but Path B win on extensibility / simplicity / transparency / cost?"* On yes, recommend Path A with Path B's operational feature grafted on, naming the grafted feature so the user knows what came from where.
### Final output format
```
## Parallel Exploration: [Problem Title]

### Paths Explored (N=[n])
- Path 1: [Name] — [one-sentence summary]
- Path 2: [Name] — [one-sentence summary]
...

### Analysis
[2–4 sentences per path covering correctness, complexity, and notable trade-offs.
Call out any errors found in subagent reasoning.]

### Recommendation
**Best approach: [Name]**
Reason: [2–3 sentences — why this wins given the stated constraints]

[Optional] **Hybrid possibility:** [Name] + [Name]
How: [1–2 sentences on how to combine them and what you gain]

### Implementation Sketch
[Pseudocode or high-level code outline of the recommended approach.
Not a full implementation — enough to unambiguously communicate the algorithm.]
```
## Step 5 — Generate Exploration Proposal Document
1. `--no-proposal` always skips.
2. `--proposal` always writes: the opt-in for an algorithmic run.
3. Otherwise: an architecture problem (Step 0 ran) writes it by default, because it holds cross-cutting context that is hard to reconstruct; an algorithmic problem (Step 0 skipped) skips it by default, because the exploration is self-contained in the conversation.
To write: `Proposal/EXO-{problem-slug}.md`, `{problem-slug}` being a lowercase-hyphenated summary of the problem title (e.g., `sandbox-e2e-tests-electron`). **Read** `resources/proposal-template.json` and fill the sections it defines; Context Sources appears only when Step 0 ran.
Collect as the steps run:
| Step | What to capture |
|------|----------------|
| Step 0 | Loaded skills, domain detection results |
| Step 1 | Matched signals, extracted keywords, loaded entry ids |
| Step 2 | Selected paths, rejected paths with reasons, N |
| Step 3 | Each filled brief and each returned report |
| Step 3.5 | The shared test set and the pass/fail matrix, or the recorded gap |
| Step 4 | Scoring matrix, validation notes, hybrid analysis, recommendation |
- If synthesis fails partway, write a partial document naming the failure point.
- Create `Proposal/` if it does not exist.
- A failed write is **non-blocking**: the conversation output stands.
## Error Handling
| Failure | What to do |
|---|---|
| A script exits non-zero, or prints something that is not JSON | Report its stderr verbatim and stop. Do not switch to the fallback mid-run: an input the schema rejected (exit `1`) is rejected there too. |
| `load-entries.js` returns `unknownIds` | Report the ids and continue without those entries. |
| A resource file named by a step is missing or unreadable | Name the file and stop. |
## Reference Files
Every JSON data file in `resources/` has a schema beside it.
- [Pre-slim catalog mapping](resources/retired/2026-05-16/MAPPING.md) — read only when asked how a retired paradigm, structure or strategy id maps to the current catalog
**Never read from `docs/` or `examples/`** (human-readable versions of this material).
