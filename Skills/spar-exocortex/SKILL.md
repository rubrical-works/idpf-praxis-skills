---
name: spar-exocortex
description: Adversarial propose-attack-measure analyst for algorithmic and code-design problems. A baseline proposal is attacked with a concrete breaking input, a challenger takes a different approach, both run against a shared test harness, and a judge decides or demands round two. Use when a single plausible algorithm or code design needs stress-testing against a failing input before it is trusted.
effort: high
type: invokable
version: "1.1.3"
frameworkCompatibility: ">=0.80.0"
lastUpdated: "2026-12-30"
license: Complete terms in LICENSE.txt
category: analysis
relevantTechStack: [algorithms, data-structures, execution-validation, adversarial-analysis, json-schema]
argument-hint: "[--parallel-attack] [--max-rounds N] [--no-proposal] [--proposal] [--execution-timeout-ms N]"
copyright: "Rubrical Works (c) 2026"
---
# Spar Exocortex — Adversarial Algorithm / Code-Design Analyst
For algorithmic and code-design questions via **adversarial propose-attack-measure loop**: baseline proposal, attacker producing concrete failing input, challenger proposing a different approach surviving the attack, execution harness running both candidates against attacker's input + shared edges, judge deciding or demanding round two.
**Execution-backed validation is intrinsic:** no output without running candidate implementations (see Layer 2).
## Runtime Requirements
Applies **No-Runtime Fallback Pattern** at orchestration layer + **Execution-backed special case** at execution layer. Two preflight concerns, independent.
### Layer 1 — Orchestration preflight (Pattern 4)
Orchestration (schema validation of attacker/challenger/judge outputs; results aggregation; round-two state-keeping) is Node-backed by default. When Node absent, Claude orchestrates inline against same JSON schemas, prose-validating instead of running `node scripts/validate-output.js`.
|Path|Requires|What it does|
|---|---|---|
|**Primary (default)**|Node.js 24+ on `PATH`, `ajv` 8 or later|Invokes `${CLAUDE_SKILL_DIR}/scripts/validate-output.js` against bundled JSON schemas (`baseline-schema.json`, `attacker-output-schema.json`, `challenger-report-schema.json`, `execution-result-schema.json`, `judge-output-schema.json`). Deterministic, sub-second.|
|**Fallback**|None|Claude reads each schema from `${CLAUDE_SKILL_DIR}/resources/`, applies required-field + type rules procedurally. Higher token cost; same schema source of truth.|
Both paths produce same downstream JSON envelopes. Path selection at preflight.
### Layer 2 — Execution-target adapter preflight (intrinsic, scope-statement variant)
Execution harness runs candidates against shared test cases + attacker's failing input + subagent-named edges. Requires target-language adapter. Initial release ships **JavaScript/TypeScript** (Node 24+) **and Python** (3.11+, run as `python3`, `python` or `py -3`). TypeScript types are stripped before running: erasable syntax only (no `enum`, runtime `namespace`, parameter properties). **One adapter suffices** — JS/TS served by Node alone; Python served by Python alone.
No adapter for target language is a **scope boundary**, not fallback gap. No reasoning-only fallback: a non-executing adversarial loop is a different skill, closer to `/engage-exocortex`. Preflight halts with a scope-statement diagnostic naming supported languages and the choice (install a supported runtime, or use a different skill).
### Preflight (before any workflow step)
```bash
node --version
python3 --version
python --version
py -3 --version
```
A missing command is not an error. Python is available when one of the last three reports Python 3.11+.
1. **If Node.js 24+ is available and Ajv 8 resolves from the skill's scripts** (`node -e "require.resolve('ajv/dist/2020',{paths:['${CLAUDE_SKILL_DIR}/scripts']})"`) → orchestration primary path. Validate subagent outputs as under "Validating subagent output".
2. **If Node.js 24+ is available but that probe fails** (`ajv` missing, or older than 8) → HALT: *"This skill validates subagent outputs against bundled JSON Schemas with `ajv` 8. Either install `ajv` 8 (`npm install --prefix "${CLAUDE_SKILL_DIR}" "ajv@^8"`) or use the inline orchestration fallback, which checks the same schemas in prose."*
3. **If Node is unavailable** → surface the Pattern 4 diagnostic: *"spar-exocortex orchestrates an adversarial propose-attack-measure loop and validates subagent JSON outputs against bundled schemas. Without Node, Claude can perform the same validation inline from the schemas in `resources/`, at higher token cost. Or install Node.js 24+ from https://nodejs.org/ for the scripted path."* Then execute the Orchestration Fallback Procedure below.
**Execution-target adapter enumeration (always runs, regardless of orchestration layer):**
4. **Enumerate adapters** based on preflight commands:
   - **Node 24+ present** → `js`, `ts` problem languages supported (Node adapter; `ts` is erasable syntax only).
   - **A Python command reporting 3.11+** → `python` problem language supported (Python adapter).
   - **Neither present** → halt with scope-statement diagnostic below.
5. **Match problem language.** Parse user's problem to detect target language (from `--language` flag, problem prose, or default to `js` when ambiguous). If detected language has an adapter, proceed. If not, halt with scope-statement diagnostic.
**Scope-statement diagnostic (no adapter for problem target language):** *"spar-exocortex requires an execution-target adapter for the problem's target language. The skill ships JavaScript/TypeScript (Node 24+) and Python (3.11+) adapters. Your problem appears to target {language}, which is not in the supported set. Adversarial validation in this skill is execution-backed by design — there is no reasoning-only fallback for this layer (that's `/engage-exocortex`'s cooperative refraction pattern). Options: (1) Reframe the problem in a supported language (JavaScript, TypeScript, or Python). (2) Install one of the supported runtimes ({needed_install}) and rerun. (3) Use `/engage-exocortex` for reasoning-only cooperative exploration of the problem."*
Preflight returns `{ orchestration: { runtime: "node" | "none", reason: string }, execution: { adapters: string[], supportedLanguages: string[], problemLanguage: string | null, supported: boolean } }`.
### Orchestration Fallback Procedure
When Node is unavailable (or the operator uses the no-Node path), perform schema validation inline. Covers schema validation only; **execution harness layer is still required and uses whichever adapter is available regardless of orchestration layer.**
#### Inline replacement for `scripts/validate-output.js`
1. **Read the relevant schema from disk.** Each subagent dispatch has corresponding schema file under `${CLAUDE_SKILL_DIR}/resources/`:
   - `baseline-schema.json` — baseline proposal envelope.
   - `attacker-output-schema.json` — attacker's failing-input envelope.
   - `challenger-report-schema.json` — challenger's design + implementation envelope.
   - `execution-result-schema.json` — per-case execution result envelope.
   - `judge-output-schema.json` — judge's decision envelope.
2. **Check the output** against the schema's `required`, `type` and `enum` constraints, array items included.
3. **Emit validation feedback** in same shape script would produce: `{ ok: boolean, errors: [{ path: string, message: string }] }`.
4. **Re-dispatch on failure** (one retry per subagent, matching script's behavior). Second failure marks output `validationFailed` and judge sees partial data.
### Known fallback limitations (Layer 1 only)
- **No $ref resolution.** Fallback validates top-level shape; cross-schema `$ref` references not walked. Schemas in `resources/` are written flat (no $ref) for this reason.
- **No additional-properties enforcement.** Extra fields tolerated on fallback; script's `additionalProperties: false` is structural-only on the inline path.
- **Token cost.** Reading schema per dispatch adds ~500–1500 tokens per invocation vs. script's sub-second deterministic check.
Execution-harness layer has **no fallback** — see scope-statement diagnostic.
## When to use
Use `/spar-exocortex` for **algorithmic or code-design questions where there is a single cleanest-looking answer and you want pressure applied to it**.
|Signal|Use spar-exocortex|Use a sibling|
|---|---|---|
|Single concrete approach in mind, want it stress-tested|✓|—|
|"Is this LRU cache implementation correct under concurrent reads?"|✓|—|
|"Will this hash function collide on adversarial inputs?"|✓|—|
|Open-ended exploration of multiple approaches|—|`/engage-exocortex` (cooperative refraction, N paths)|
|Business/market/strategy question|—|`/engage-prism` (cooperative) or `/debate-prism` (adversarial)|
|Product/UX design exploration|—|`/engage-forge`|
**Do NOT use for:**
- Reasoning-only validation, or a host with neither Node nor Python — use `/engage-exocortex` and document the limitation.
- Non-algorithmic/non-code-design questions — adversarial validation needs an executable artifact to stress.
- Cross-language interop problems requiring multi-language coordination — out of scope (single-adapter-per-invocation).
## Options
|Flag|Description|Default|
|---|---|---|
|`--parallel-attack`|Dispatch attacker + challenger together (challenger doesn't see attack). Faster, weaker pressure.|*(sequential: challenger sees attack)*|
|`--max-rounds N`|Cap rounds judge can demand.|`2`|
|`--no-proposal`|Skip writing proposal.|*(default depends on domain: algorithmic off, architecture on)*|
|`--proposal`|Force proposal on (override algorithmic-default-off).|—|
|`--execution-timeout-ms N`|Per-case execution timeout.|`5000`|
|`--language <js|ts|python>`|Override detected target language.|*(detected from problem prose)*|
## Core Workflow
### Step 0 — Preflight
Run both preflight layers. A scope-statement halt ends the run. `runtime: "none"`: the Orchestration Fallback Procedure replaces `validate-output.js`.
### Validating subagent output
```bash
node "${CLAUDE_SKILL_DIR}/scripts/validate-output.js" <schema> --file <output.json>
```
`<schema>` is `baseline`, `attacker`, `challenger`, `execution-result`, `judge` or `proposal-template`. For the challenger add `--baseline <baseline.json>`; without it the anti-overlap check is skipped. Exit 0 is valid. Exit 1 is invalid: re-dispatch once. Exit 2 is a usage or configuration error: fix it, do not re-dispatch.
### Step 1 — Parse problem + draft baseline
Primary agent parses user's problem and drafts a **single** baseline solution:
1. **Algorithm sketch** — concise prose (data structures, key operations, complexity claim, invariants).
2. **Minimal runnable implementation** in user's target language (detected at preflight). Self-contained and executable by harness against standard test set.
3. **Recorded fields:** `targetComplexity` (e.g., `O(n log n)`), `invariantChoice` (what's precomputed vs. computed online), `targetLanguage`, `implementation` (text).
Output conforms to `baseline-schema.json`.
**Candidate contract** (include it in the challenger brief too): the implementation defines `solve(input)`, taking one JSON value and returning one. In JS/TS it is a top-level `function solve` or `module.exports.solve`, with no `require`, `import` or `export`. In Python it is a top-level `def solve`.
### Step 2 — Dispatch attacker (first subagent)
Attacker's job: produce a **concrete failing input or scenario** breaking baseline. Output schema (`attacker-output-schema.json`) requires:
|Field|Description|
|---|---|
|`inputType`|One of: `correctness` \| `complexity-blow-up` \| `operational-failure`|
|`failingInput`|Executable input data, OR a concrete scenario when the failure mode is operational (e.g., "concurrent read during eviction"). Verbal-only criticism is rejected and triggers one re-dispatch.|
|`expectedVsActual`|What baseline produces vs. what's correct.|
|`argumentWhyBreaks`|Brief argument tying input to failure mode.|
**Enforcement:** the schema rejects only an empty `failingInput`; prose criticism passed as a string validates, so check yourself: if `failingInput` holds neither executable data nor a concrete scenario, re-dispatch the attacker **once**. Second failure marks the path `attackerValidationFailed` and the judge sees the partial state.
### Step 3 — Dispatch challenger (second subagent)
Challenger's job: propose a **different approach** surviving attacker's input. Output schema (`challenger-report-schema.json`) requires:
|Field|Description|
|---|---|
|`targetComplexity` OR `invariantChoice`|Must differ from baseline's value (schema-level anti-overlap; duplicate fails validation).|
|`implementation`|Self-contained executable text in target language.|
|`argumentWhyResists`|Brief argument tying new design to attacker's input.|
|`addressesAttack`|Boolean — true iff challenger explicitly addressed attacker's named failure mode. In **sequential** mode, this MUST be true; in **parallel** mode, it MAY be false (challenger didn't see the attack).|
**Modes:**
- **Sequential (default):** challenger receives attacker's output and must explicitly address it. No schema or script checks `addressesAttack`: check it is true yourself; re-dispatch once if not.
- **Parallel (`--parallel-attack`):** attacker and challenger dispatched simultaneously; challenger must produce a meaningfully-different approach but not asked to address the attack directly.
### Step 4 — Execution harness
Primary agent (or dedicated executor subagent) runs **both** baseline and challenger implementations against three test sets:
1. **Shared standard tests** for problem domain (canonical edges per problem type).
2. **The attacker's `failingInput`.**
3. **Subagent-named edges** (any edges either subagent named).
**The harness is not a sandbox.** Candidate code (Python or `node:vm`) has your account's file, network and process access. Read each candidate before running it. If one touches files, network, processes or environment, do not run it: tell the user what it does and let them decide.
Write each `implementation` to its own file (`.js`, `.ts` or `.py`) and the cases to `cases.json`:
```json
[{ "name": "standard:0", "input": [3, 1, 2], "expected": [1, 2, 3], "kind": "standard" }]
```
`kind` is `standard`, `attacker` or `edge`. Derive every `expected` from the problem statement, never from a candidate's output. An operational-failure `{scenario, trigger}` becomes a case by encoding the trigger's operation sequence as `input`.
```bash
node "${CLAUDE_SKILL_DIR}/scripts/run-harness.js" --language <js|ts|python> \
  --baseline <file> --challenger <file> --cases <cases.json> --timeout-ms <N>
```
`--timeout-ms` takes `--execution-timeout-ms`. The harness picks the adapter and prints one result per candidate × case, per `execution-result-schema.json`: `candidate`, `case`, `outcome` (`pass` | `fail` | `timeout` | `error`), optional `wallClockMs`, and `errorMessage` for `timeout` and `error`.
**Limits:**
- Per-case timeout: `--execution-timeout-ms` (default 5000ms); an overrunning candidate is killed at latest 2s later and recorded `timeout`.
- No memory cap is enforced.
- A candidate may print: output goes to the adapter's stderr, outcome unchanged. Over 256 MB from one candidate on one case is recorded `error`.
- A fresh process per candidate run separates state between cases, nothing more.
### Step 5 — Judge pass (third subagent)
Judge reads baseline (with implementation), attacker output, challenger report (with implementation), execution results table. Output schema (`judge-output-schema.json`):
|Field|Description|
|---|---|
|`decision`|One of: `endorse-baseline` \| `endorse-challenger` \| `demand-round-two`|
|`decisiveResult`|Specific execution result settling decision (e.g., "challenger passed attacker-input where baseline timed out"). If reasoning-decisive, set to literal `"no execution decisive — decided on reasoning"` and fill `reasoningJustification`.|
|`reasoningJustification`|Required iff `decisiveResult == "no execution decisive — decided on reasoning"`.|
|`operationalGraft`|Required iff problem is ops-critical (see Step 5a). Records answer to the "winner-on-architecture-vs-loser-on-{extensibility,simplicity,transparency,cost}" question with concrete evidence.|
|`roundTwoRationale`|Required iff `decision == "demand-round-two"`. Explains what needs stronger pressure.|
#### Step 5a — Operational-graft hybridization (ops-critical problems only)
When domain detection flags the problem **ops-critical** (production system, user-facing reliability, distributed coordination, data integrity), judge MUST apply the operational-graft question:
> *"The winner wins on architecture. Does the loser win on extensibility, simplicity, transparency, or cost? If yes, name one concrete graft from loser → winner."*
Catches the failure mode where the cleanest-looking solution is architecturally optimal but operationally fragile. Graft answer goes into `operationalGraft.{wins, grafts}`; explicit `none` (with rationale) is acceptable.
### Step 6 — Round-two gate
Trigger: judge sets `decision: "demand-round-two"` AND current round number < `--max-rounds`.
Round-two:
1. Current winner (baseline or challenger from round one) becomes the new baseline.
2. Primary agent re-dispatches **a fresh attacker** against the new baseline. Attacker briefs include round-one execution-result history to avoid duplicating prior attack.
3. Primary agent re-dispatches **a fresh challenger** with stronger divergence requirements (new baseline's `targetComplexity` + `invariantChoice` become forbidden values for the challenger).
4. Execution harness re-runs against the new attacker's input + accumulated subagent-named edges from both rounds.
5. Judge pass produces final decision; no further rounds permitted.
If `--max-rounds` is hit, current round's judge MUST output `decision: "endorse-baseline"` or `"endorse-challenger"` — no more round-two requests. Neither the judge schema nor `validate-output.js` checks the round number: compare it with `--max-rounds` yourself before acting, and re-dispatch a judge that demands another round.
### Step 7 — Proposal
**Default routing by domain:**
- **Algorithmic problems:** proposal off (`--no-proposal` default). User opts in via `--proposal`.
- **Architecture problems:** proposal on. User opts out via `--no-proposal`.
When proposal on, write `Proposal/SPAR-{problem-slug}.md` with:
- Baseline + implementation.
- Attacker output (all rounds).
- Challenger output + implementation (all rounds).
- Execution results table.
- Judge output (final round).
- Round history if round-two fired.
- Operational-graft answer if ops-critical.
Structured fields are defined in `resources/proposal-template-schema.json`.
## Error Handling
|Failure Mode|Expected Behavior|
|---|---|
|Node missing (orchestration layer)|Surface Pattern 4 diagnostic; switch to Orchestration Fallback Procedure (schema validation inline). Do **not** halt.|
|Node present but `ajv` missing|HALT with Pattern 4 diagnostic: install `ajv` 8 for the orchestration primary path, or use the inline fallback.|
|Execution-target adapter not available for problem language|HALT with scope-statement diagnostic (see Layer 2). No reasoning-only fallback.|
|Attacker output fails schema validation|One re-dispatch; second failure marks `attackerValidationFailed` and judge sees partial state.|
|Challenger output fails schema validation (e.g., same `targetComplexity` as baseline)|One re-dispatch; second failure marks `challengerValidationFailed` and judge sees partial state.|
|Execution times out (per-case)|Record outcome `timeout` and continue. Judge sees timeout in results table.|
|Execution errors (runtime exception in candidate code)|Record outcome `error` with `errorMessage`; continue.|
|Round-two demanded after `--max-rounds` hit|Judge prompt explicitly forbids `demand-round-two` in last round; the primary agent checks the round number and re-dispatches the judge.|
|Proposal write fails|Log warning; conversation output still valid (proposal is artifact, not a gate).|
