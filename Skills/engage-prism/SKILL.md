---
name: engage-prism
description: JSON-driven parallel analyst for business, marketing, and financial questions. Refracts one question into multiple analytical spectra, mandates live web research with schema-conformant citations, and synthesizes structured subagent reports into a single recommendation. Use when a question about business strategy, marketing, financial or capital markets, market sizing, or business and market trends depends on current external information, or when the user asks to analyze, compare, or explore options for a business decision.
effort: high
type: invokable
version: "2.0.0"
frameworkCompatibility: ">=0.80.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: analysis
relevantTechStack: [business-analysis, market-research, financial-analysis, web-research, parallel-exploration, json-schema]
sharedScripts: [match-signals.js, match-signals-input-schema.json]
argument-hint: "[--paths N] [--no-proposal] [--no-web] [--model <opus|sonnet|haiku|fable>] [--confirm-keywords] [--structured-routing]"
copyright: "Rubrical Works (c) 2026"
---
# Engage Prism — Parallel Business / Market / Finance Analyst
## Runtime Requirements
Applies the **No-Runtime Fallback Pattern**. Two paths, chosen by preflight:
|Path|Requires|What it does|
|---|---|---|
|**Primary (default)**|Node.js 24+ on `PATH`; `ajv` optional|Runs `scripts/match-signals.js`, `scripts/load-entries.js`, `scripts/anti-overlap-validator.js` — deterministic, ~20–100× cheaper than inline. Input schema-validated when `ajv` resolves; otherwise scripts still run and say so.|
|**Fallback**|None (Claude inline)|Claude reads `resources/cross-references.json`, `paradigms.json`, `structures.json`, `strategies.json` and applies matching, selective loading and anti-overlap rules procedurally. Higher token cost; no input schema validation; output structurally equivalent.|
Both paths produce `{ok, confidence, matchedSignals, unmatchedKeywords, scores, paths}`; the path is chosen once at preflight.
**WebFetch / WebSearch** required by default on both paths: every subagent path researches live and cites sources. Where WebFetch is not in a tool list, a page fetched through the built-in `web-fetch` agent (Agent tool) counts as a WebFetch. When unavailable (sandbox, `--no-web`), each report records the degradation.
### Preflight (runs before Step 0)
Before any other step, the primary agent MUST run:
```bash
node --version
```
Then:
1. **Node.js 24+ and `ajv` importable (`node -e "require('ajv')"`)** → primary path, input validation active. Each script envelope carries `"validation": "passed"`.
2. **Node.js 24+ but `ajv` is missing** → **do not halt.** Scripts run, emit one stderr line naming the missing module, set `"validation": "unavailable"` in the envelope, exit `0`. Tell the user: *"Script inputs are not being validated because `ajv` is not resolvable here; the output is still usable. Install `ajv` (`npm install ajv` in the skill directory or globally) to turn validation on."* Proceed, reading the output with more care.
3. **Node present but older than 24** → say in one line: *"Node {version} found; the primary path needs Node.js 24+ (https://nodejs.org/). Using the inline fallback."* Then use the Fallback Procedure below.
4. **If Node is unavailable** → tell the user, in this order: *"engage-prism matches user keywords to analyst routing signals and selects N path candidates with three Node scripts. Without Node, Claude can perform the same matching inline from the JSON catalogs, at ~20–100× the tokens, with no input schema validation and possibly different ranking within ties. Or install Node.js 24+ from https://nodejs.org/ for the deterministic primary path."* Then execute the Fallback Procedure below.
Preflight returns `{ runtime: "node" | "none", reason: string, ajv: boolean }`. Node older than 24 returns `runtime: "none"` with the version found in `reason`.
### Fallback Procedure
When preflight returned `none`, three inline operations replace the three script calls. The first two apply only under `--structured-routing`; the default flow uses only the third's source-class rule.
#### Inline replacement for `match-signals.js`
1. **Read signals catalog** `Skills/engage-prism/resources/cross-references.json`: `signals[]`, each `{id, keywords[], paradigms[{id, weight}], structures[{id, weight}], strategies[{id, weight}]}`.
2. **Optional: read fallback config** `Skills/engage-prism/scripts/match-signals-config.json`; keep non-empty `fallbackAllowlist`, `fallbackPath`, `fallbackConfidence`, `fallbackMessage` for step 5.
3. **Normalize user keywords.** Lowercase, trim, hyphens/underscores → single spaces, collapse spaces.
4. **Match each signal.** Normalize its keywords the same way. Score each user keyword by tier (highest wins):
   - **1.0** — exact normalized-string match.
   - **0.7** — word-boundary match (shorter string is a whole-word substring of longer: non-alphanumeric boundaries or string edges).
   - **0.3** — shorter string ≥ 4 characters and contained in longer (no boundary needed); or a light suffix-strip (drop `s`, `es`, `ing`, `ed`, `al`, `ly`, residue ≥ 4 characters) aligns both stems on a whole-word match (`agriculture` ~ `agricultural`).
   - **0** otherwise.
   Signal relevance = max tier across its keywords. Collect user keywords scoring > 0 in `matchedKeywords`.
5. **No-match case.** If no signals scored > 0:
   - Fallback config present and a normalized user keyword overlaps an allowlist term (substring either direction) → emit `ok: true, confidence: <fallbackConfidence>, fallback: true, matchedSignals: [], paths: [{paradigm, structure, strategy from fallbackPath}], message: <fallbackMessage>` and exit.
   - Otherwise emit `ok: false, matchedSignals: [], message: "No matching paradigms found for the given problem characteristics."` and go to Step 1c's adaptive-mode branch.
6. **Aggregate weighted scores.** Sum matched signals' `paradigms[i].weight` per paradigm `id`; same for structures and strategies. Sort each descending.
7. **Select top-N paths.** For each of N (default 3), pick the highest-scoring unused paradigm; pair it with the best-unused structure and strategy, least-used-first tiebreaker (lowest use count across selected paths, then highest score).
8. **Compute confidence.** Mean of per-signal relevance scores across matched signals.
9. **Emit JSON envelope.** Same shape as script: `{ok, confidence, matchedSignals: [{id, matchedKeywords, relevance}], unmatchedKeywords, scores: {paradigms, structures, strategies}, paths: [{paradigm, paradigmScore, structure, structureScore, strategy, strategyScore}]}`.
#### Inline replacement for `load-entries.js`
For each selected id, read its resource file (`resources/paradigms.json` → key `paradigms`, `resources/structures.json` → key `families`, `resources/strategies.json` → key `strategies`) and load only the entry whose `id` matches. Skip and record unknown ids. Keep loaded content under the script's 10K-token soft limit — warn when approaching it.
#### Inline replacement for `anti-overlap-validator.js`
Apply these five checks in this exact order (Rules 3 and 4 are conditional on the matched signals):
1. **Rule 1 — Paradigm/structure uniqueness.** No two paths share a `(paradigm, structure)` tuple; on a duplicate, swap the lower-ranked path's structure to its next-best candidate.
2. **Rule 2 — Distinct primary paradigms** where possible; if N exceeds available paradigms, flag the repeats.
3. **Rule 3 — External-comparison strategies required for valuation/sizing/competitive signals.** If matched signals include `market-entry-attractiveness`, `market-size-estimate`, `equity-fair-value`, or `earnings-thesis-update`, the chosen strategies must include one of `benchmark-comparison`, `triangulation`, `primary-vs-secondary-sources`. Otherwise record `{description: "External-comparison strategies required for valuation / sizing / competitive signals", missingStrategySet: [the three]}`.
4. **Rule 4 — Risk-aware strategies required for scenario/shock-family signals.** If matched signals include `geopolitical-risk-positioning`, `commodity-shock-exposure`, `tactical-positioning-short-horizon`, or `scenario-stress-test`, the chosen strategies must include `ev-vs-risk-framing` or `sensitivity-analysis`. Otherwise record the violation similarly.
5. **Source-class diversity.** Every path declares a distinct, non-empty `primarySourceClass`; on a shared class, swap one to a different documented class (`primary-filing`, `practitioner-retrospective`, `quantitative-dataset`, `adversarial-bear-source`, `trade-press`, `analyst-coverage`). Missing or empty `primarySourceClass` is itself a violation.
If any rule fails, surface the violations; the orchestrating step re-picks paths or accepts with a noted limitation.
### Known fallback limitations
- **No input schema validation.** Fallback does not check user keywords or path counts against the scripts' input schemas.
- **Ranking-within-ties may drift.** The script breaks ties in a fixed order; inline may differ. Same set unless a tie spans the N boundary.
- **Scoring precision.** Script rounds to three decimals; treat unrounded inline floats as equivalent.
- **Token cost.** Inline path reads the full catalog into context, ~20–100× the tokens of the script invocation.
## When not to use this skill
- Code, algorithm, or IT-architecture questions — use `engage-exocortex` instead; do not run both skills on one question.
- Questions fully resolvable from the repository or a single document — a direct answer is cheaper.
- **Trade execution or order placement** — this skill never executes trades, places orders, or interacts with brokerage APIs. Analysis of specific securities is permitted; transactional actions are not.
- **Substitute for licensed clinical, legal, or regulatory judgment** — the skill analyzes specific securities, options, or positions but does not replace a licensed professional; such outputs carry the Disclaimer template below.
## Options
|Flag|Description|Default|
|---|---|---|
|`--paths N`|Number of parallel paths to explore (2-4)|3|
|`--no-proposal`|Skip writing the proposal document|*(writes proposal)*|
|`--model <model>`|Subagent model: `opus`, `sonnet`, `haiku`, or `fable`|*(none passed — usually the session's model)*|
|`--no-web`|Suppress web research (sandboxes without WebFetch / WebSearch); every report records the degradation|*(web required)*|
|`--confirm-keywords`|Opt-in: enforce the Step 1 keyword-confirmation `AskUserQuestion` gate (contexts where a wrong-signal dispatch is expensive)|*(off — gate skipped)*|
|`--structured-routing`|Opt-in: route path selection through `match-signals.js` and the catalog (catalog-driven rejected angles; unfamiliar domains)|*(off — taxonomy is advisory palette)*|
## Core Workflow
0. **Step 0** — scope the web research (always).
1. **Step 1** — parse the question, restate it with its keywords, name N paths directly. Steps 1b–1c (signal matching, selective loading, match tier) run only under `--structured-routing`.
2. **Step 2** — settle N, check path diversity, add a red-team (bear) path when the question is directional.
3. **Step 3** — spawn N subagents in parallel, then run the return validation checklist on each report.
4. **Step 4** — synthesize: validate claims, score, hybridize, audit disagreement, recommend.
5. **Step 5** — write the proposal and its audit sibling (skipped by `--no-proposal`).
## Step 0 — Web-Research Scoping (Mandatory)
**Required**: these questions depend on current external information.
### What to scope
Before naming paths, produce a research plan — **what** each subagent fetches and **how recent**:
1. **Entity anchors.** Names, tickers, geographies, industries, products, events.
2. **Source classes.** E.g., *news, earnings transcripts, regulatory filings, analyst reports, trade press, industry bodies, official statistics, company pages, review sites*.
3. **Recency window.** E.g., *last 30 days* (trend), *last earnings cycle* (equity), *last 12 months* (market sizing).
4. **Authority preferences.** Primary sources (filings, regulators, official statistics) > aggregators > opinion.
5. **Budget.** Fetches per path (default 3–5).
6. **`freshnessClass`.** Classify the question as `geopolitical`, `market`, or `general` (default `general`). Sets the recency gate's threshold; passed in every brief.
Record the plan in the proposal's Research Plan section; subagents inherit it via the brief.
### Citation discipline
Every claim in a subagent report that is **not a derivation from another cited claim** must cite a source conforming to `resources/citation-schema.json`:
```json
{
  "title": "string",
  "url": "string (valid URL)",
  "fetchedAt": "ISO-8601 timestamp",
  "excerpt": "short quoted or paraphrased extract supporting the claim"
}
```
Reports without schema-conformant citations are flagged in synthesis and deprioritized.
### Degradation path
When WebFetch / WebSearch are unavailable (sandbox, offline, `--no-web`), each report sets `webResearch.performed = false` with a non-empty `reason`, and the final recommendation surfaces the degradation — never presented as research-grounded.
**Attempted-call evidence required.** `webResearch.performed = false` requires `webResearch.attemptedCalls[]` with at least one conforming entry — `method` (`WebFetch`, `WebSearch`, or `web-fetch`), `targetUrl` or `query`, `errorMessage`, optional `httpStatus`, `attemptedAt` (ISO-8601) — and at least one alternative source (different URL or query) tried before declaring unavailability. A bare claim of tool unavailability without any attempted call is a contract violation. Gate 2 of the Step 3 checklist enforces this.
### Recency gate (fast-moving topics)
Fast-moving topics (active geopolitical events, live markets, breaking news) can anchor on stale fetches. Brief every subagent on these rules; gate 3 of the Step 3 checklist enforces them.
- **Threshold by `freshnessClass`:** `geopolitical` / `market` = 24h; `general` = 72h. Overridable per-run.
- **Date-qualified queries:** for time-sensitive entities, include the current date (`YYYY-MM-DD` or `last 24h`) in at least one search query before accepting results.
- **≥2 independent citations per anchor:** a probability weight or price level enters synthesis as an anchor only with 2 independent citations (distinct domains). Single-source anchors are tagged `anchorEvidence="single-source"` and deprioritized in scoring.
## Step 1 — Parse Question and Confirm Keywords
1. **Parse the question** — decision at stake, constraints, what a useful answer looks like.
2. **Extract signal keywords** from the question and Step 0 entity anchors.
### Keyword Confirmation Gate (opt-in via `--confirm-keywords`)
**Default: skipped.** The primary agent restates the interpreted question and keywords inline and proceeds to naming paths; the user can still redirect.
**3. If and only if `--confirm-keywords` is set, confirm keywords with the user** using `AskUserQuestion`:
- Restate the interpreted question in 1–2 sentences; list the extracted keywords.
- Question: `"I'll analyze: {restated question}\n\nExtracted keywords: {keyword list}\n\nWeb-research plan: {plan summary}"`
- Options: `"Confirmed — proceed"`, `"Let me adjust keywords"`, `"Rephrase the question"`, `"Adjust research plan"`
**On user response (when `--confirm-keywords` is set):**
- **"Confirmed — proceed"**: name paths.
- **"Let me adjust keywords"** / **"Adjust research plan"**: accept the changes; re-display for re-confirmation.
- **"Rephrase the question"**: re-parse from scratch.
When the flag is set, nothing is matched or dispatched before this gate passes.
### Default routing — primary agent names paths directly in one sentence each
Without `--structured-routing`, the default flow skips signal matching: the primary agent names the N paths itself, one sentence each, grounded in Step 0's entity anchors and source classes. The `resources/` catalogs are an optional palette — it MAY open one of `paradigms.json`, `structures.json`, or `strategies.json` to pull a specific entry into a brief, but MUST NOT load the full catalog or route with the matcher.
- Rejected angles: one inline line each, no catalog lookups.
- `--paths N` caps the count (default 3, bounds 2–4). Then go to Step 2.
### Step 1b — Match Signals (only when `--structured-routing` is set)
4. Run the signal matcher on the keywords. **Path selection is set by preflight:**
   - **Primary path (preflight returned `node`):**
     ```bash
     node scripts/match-signals.js "keyword1" "keyword2" [...] [--paths N]
     ```
     Matches keywords against `resources/cross-references.json`, aggregates weighted scores, returns top N path candidates as JSON.
   - **Fallback path (preflight returned `none`):** follow "Inline replacement for `match-signals.js`" above. Same JSON envelope shape.
5. Parse the output — `ok: true` means matches were found. Use `scores.paradigms`, `scores.structures`, `scores.strategies` for path selection in Step 2.
**Low-confidence result (`fallback: true`):** no signal matched, but a finance/macro term gave one default path. The primary agent relays the envelope's `message` and asks the user one keyword-refinement question before dispatch; never proceed as if a real match occurred.
### Selective Loading
Load only the top-scoring matched entries. **Path selection is set by preflight:**
- **Primary path (preflight returned `node`):**
  ```bash
  node scripts/load-entries.js paradigm <id1> [id2] [...]
  node scripts/load-entries.js structure <id1> [id2] [...]
  node scripts/load-entries.js strategy <id1> [id2] [...]
  ```
- **Fallback path (preflight returned `none`):** follow "Inline replacement for `load-entries.js`" above.
Do **not** read the full resource files indiscriminately on either path.
**Token budget:** keep combined output under 10K tokens (the script warns; on the fallback path stop loading near the limit).
### Step 1c — Classify Match Quality
After the matcher returns, classify the result:
|Tier|Condition|Mode|
|---|---|---|
|**Strong**|3+ matched signals with at least 2 distinct primary paradigms|Structured|
|**Weak**|1–2 matched signals, or all signals share the same primary paradigm|Structured with adaptation|
|**None**|Zero matched signals (`ok: false`)|Adaptive mode (tension-driven)|
Report the tier to the user inline before naming paths.
When no signals match, switch to **adaptive mode**: identify 2–4 fundamental tensions in the question (e.g., *growth vs. margin*, *build vs. buy*, *early vs. late entry*, *concentrated vs. diversified*, *qualitative vs. quantitative evidence*) and define each path by a distinct resolution of them. Web research stays mandatory.
## Step 2 — Determine N and Name Paths
### Adaptive N selection (both flows)
|Question characteristics|Recommended N|
|---|---|
|One dominant analytical angle, minor variations worth checking|2|
|Multiple competing angles with real trade-offs|3 (default)|
|Question is underspecified or the decision space is unusual|4|
|User specifies a number (e.g., `--paths 3`)|User's N|
|**Weak match tier** (`--structured-routing` only)|**2**|
Never go below 2. Going above 4 is rarely useful.
### Path naming
**Default flow:** one sentence per path naming the angle and its evidence base (e.g., "Path A: top-down TAM by macro segments").
**`--structured-routing`:** path names must encode **both** the analytical paradigm and the key structure or strategy.
```
✅ Good: "Bottom-up TAM via channel-level unit economics"
✅ Good: "Comparable-company multiples with peer-group regression"
❌ Bad:  "Market sizing approach"
```
### Anti-overlap check
**Both flows — every path declares a distinct `primarySourceClass`.** On the primary path run this before spawning subagents, one `"name=primarySourceClass"` argument per path:
```bash
node -e "const v=require('./scripts/anti-overlap-validator.js');console.log(JSON.stringify(v.validateSourceClassDiversity(process.argv.slice(1).map(a=>{const i=a.lastIndexOf('=');return{name:a.slice(0,i),primarySourceClass:a.slice(i+1)}}))))" "Path A=primary-filing" "Path B=trade-press"
```
Prints `{ok, violations[]}`. On `ok: false`, change the named paths per each violation's `remediation` and re-run until `ok: true`. Fallback path: apply check 5 of "Inline replacement for `anti-overlap-validator.js`".
**`--structured-routing` also:** the matcher's `paths[]` already applies paradigm diversity. Verify against `resources/cross-references.json` → `antiOverlapRules[]` that no two paths share paradigm **and** structure, each uses a distinct primary paradigm where possible, and no (paradigm, structure, strategy) tuple repeats. Then check the conditional strategy rules with the matched signal ids and chosen strategy ids, each comma-separated:
```bash
node -e "const v=require('./scripts/anti-overlap-validator.js');const [s,t]=process.argv.slice(1).map(a=>a.split(','));console.log(JSON.stringify(v.validateAntiOverlap(s,t)))" "<signal ids>" "<strategy ids>"
```
On `ok: false`, swap one path's strategy to a member of `missingStrategySet` and re-run. Fallback path: checks 1–4 of the inline replacement.
### Red-team path for directional questions (both flows)
**Trigger.** When the question carries a **stated direction** — a claim or action the user wants validated or challenged — one of the N paths MUST be a designated red-team (bear) path. Judge the intent, not the wording:
- Triggers: "Should we expand into Japan B2B SaaS in 2026?" — a named action to endorse or reject.
- Does not trigger: "What are the trade-offs of entering Japan?" — open exploration, sizing, and benchmark questions.
**Bear path brief contract.** When triggered, the bear path's brief MUST specify:
1. **Assigned angle: strongest counter-case against the stated direction.** Name the claim being attacked in plain text.
2. **Citation diversity requirement:** cite sources the for-paths did not use. The bear path's `citations[]` must share **zero URLs** with the union of the other paths' citations (gate 4 of the Step 3 checklist).
3. **`primarySourceClass`** set to a distinct adversarial class — typically `adversarial-bear-source` (short-seller reports, contrary analyst coverage, regulatory enforcement actions).
4. **Synthesis reporting:** synthesis records whether the bear path survived validation (recency, citation conformance, claim-support); the recommendation names "bear survived" or "bear failed" as a first-class signal.
## Step 3 — Spawn Subagents in Parallel
Spawn all N subagents **at the same time** using the Agent tool. Pass `--model` as the Agent tool's `model` when the flag is given; otherwise pass no `model` parameter, so subagents follow Claude Code's own subagent model order (the session's model unless a subagent definition or `CLAUDE_CODE_SUBAGENT_MODEL` sets another). Subagents research, reason, and write — including analysis of specific tickers, ETFs, options structures, and short/hedge ideas when asked — and **never execute trades, place orders, or interact with brokerage APIs**, whatever the user requests.
### Brief generation (slot-filling)
Read `resources/brief-template.json` and fill every slot in `slots[]` for each path, including `assignedAngle.primarySourceClass` and the Step 0 `researchPlan`; state the Step 1 decision constraints in `questionStatement`. Include, verbatim, each directive its `primaryAgentNotes` mark for every brief, and pass `freshnessClass`. The subagent's task is the template's `taskInstructions`.
### Report format
Subagents return JSON conforming to `resources/report-template.json`, including a `citations: []` array where each entry conforms to `resources/citation-schema.json`, and a `webResearch: { performed, reason?, fetchCount, attemptedCalls[] }` object.
### Return validation checklist
Treat every returned report as untrusted; run these gates **in this order** before synthesis. Each gate re-dispatches at most once, with the directive shown. Full rule per gate: `resources/synthesis-config.json` → `phases[validate].checks`, under the id given.
|#|Gate (check id)|Fails when|Re-dispatch directive (once)|If it fails again|
|---|---|---|---|---|
|1|Schema (`resources/report-schema.json`)|The report does not conform, or `citations` is empty while `performed=true`|None|Exclude a non-conforming report from synthesis; flag and deprioritize one with missing or malformed citations|
|2a|Web-research status (`web-research-status-check`)|`performed=false` with empty `attemptedCalls[]`|"Attempt at least one fetch before declaring unavailability."|Accept; tag `degradationEvidence="unverified"`|
|2b|Web-research status (`web-research-status-check`)|`performed=false` with non-conforming `attemptedCalls[]` entries, or `performed=true` with `fetchCount=0` (internally inconsistent)|The named primary-source URL directive below|Tag the path `evidence-fabrication-risk`|
|3|Recency (`recency-gate`)|The freshest anchor citation is older than the `freshnessClass` threshold (`ageHours = now − max(publishedAt, fetchedAt)`)|"Fetch a source dated within the last {threshold}h before re-submitting."|Accept; put `⚠️ Recency-gate degraded: freshest citation Xh old (threshold Yh)` in the path Report. Never silent.|
|4|Bear citation overlap (`bear-path-survival`)|The bear path shares a URL with another path|"Fetch counter-evidence from distinct sources (different domains) before re-submitting."|Tag `bearCitationOverlap="unresolved"`; deprioritize|
|5|Citation liveness (`citation-liveness`)|The sampled page's publish date blatantly contradicts the citation|"Fetch a current source and cite the actual published date."|Tag the path `evidence-fabrication-risk`|
**Named primary-source URL (gate 2b).** The re-dispatch MUST name one specific URL drawn from the research plan's entity anchors (e.g., `https://www.eia.gov/petroleum/supply/weekly/` for an oil question, `https://www.sec.gov/edgar/searchedgar/companysearch` for a filings question): *"You have WebFetch and WebSearch. Fetch {named primary-source URL} and cite the actual published date. A second zero-fetch return is a contract breach, not a degradation."* A generic "try harder" directive does not satisfy this.
**Two tags, never conflated.** `evidence-fabrication-risk` is behavioral (had tools, did not use them); `degradationEvidence="unverified"` is environmental (attempted, could not verify). `evidence-fabrication-risk` paths go under the proposal's fabrication-risk banner and are excluded from any `convergent: true` claim.
**Citation liveness spot-check (gate 5).** Check at least one URL per path with WebFetch. WebFetch returns an answer about the page, not an HTTP status, and has no HEAD mode: page content → reachable; a reported redirect to another host → fetch the returned URL once, then judge; a fetch error → tag the citation `urlUnreachable: true`, inventing no alternative. Pages are cached 15 minutes (a repeat is not a fresh probe); for a raw status code run `curl -I` (HEAD) through Bash. Then compare the page's publish date with `publishedAt` (or, when absent, a plausible window of `fetchedAt`).
### User-facing output contract
The subagent JSON envelope is for validation and audit, **not** for the user: serialize each path report into markdown first.
**MUST open with the disclaimer** when the Disclaimer template below applies.
**MUST serialize each path as markdown** with:
- A `## Path N: {path name}` heading
- A short narrative summary of thesis and fit; bulleted findings and recommendations
- Citations as numbered footnotes or inline links (never raw JSON)
- Numeric or tabular data as a markdown table
**MUST include a `## Synthesis` section**: evidence base (source count, authority mix, recency profile, known gaps), unsupported claims, scoring, the `convergent` flag with its disagreement points, the bear-path outcome when triggered, and any hybrid, naming what each path contributes.
**MUST include a `## Recommendation` section** naming the best angle with a 2–3 sentence reason, any degraded or fabrication-risk path, and **What would change this answer**: 2–3 bullets naming the evidence or assumption that would flip the recommendation.
**MUST append raw JSON under a collapsible block** so the audit trail survives:
````
<details><summary>Raw subagent output (JSON)</summary>

```json
{ ...validated subagent envelope... }
```

</details>
````
**MUST NOT paste raw JSON into the primary narrative.** Render first, then append.
## Step 4 — Synthesis
Read `resources/synthesis-config.json` and run its `phases[]` in `order`: validate, score, hybridize, disagreement-audit, output. The Step 3 checklist already ran the validate phase's report gates; the rest run here — `citation-conformance`, `claim-support-check` (does the excerpt support the claim?), `recency-check`, recording `bearSurvived`. The disagreement audit sets the `convergent` flag the output must surface.
## Step 5 — Generate Analysis Proposal Document (slim) + Audit JSON Sibling
**Skip if `--no-proposal` was specified.**
Write **two** artifacts side by side:
1. **Main proposal** — decision-focused markdown at `Proposal/PRISM-{question-slug}.md`. **Target: under 8KB for typical runs.**
2. **Audit sibling** — machine-readable JSON at `Proposal/PRISM-{question-slug}.audit.json`, with the top-level keys the template's `audit-pointer` section gives.
`{question-slug}` is a lowercase-hyphenated summary of the question (e.g., `expand-into-japan-b2b-saas`).
Read `resources/proposal-template.json` and render its `sections[]` in order, including the fabrication-risk banner when its `renderWhen` holds. The main proposal is narrative only: signal analysis is a one-line footnote; each path is a one-sentence brief plus a 3–6 sentence report. Raw subagent envelopes, full citation lists, `attemptedCalls[]`, signal-matching tables, and the scoring matrix go to the audit sibling. **Never paste raw JSON inline.**
## Error Handling
|Failure Mode|Expected Behavior|
|---|---|
|Node version < 24|Preflight branch 3: report the version found in one line, then use the Fallback Procedure.|
|Script input violates its schema (`ajv` present)|The script exits `1`. Fix the input; this is not a reason to fall back.|
|JSON data file fails schema validation|Report validation error with file path; halt|
|Reference file missing|Fail with clear file-not-found message|
## Important Constraints
- **Be honest about ties.** Say so when two angles are equivalent on the evidence.
- **Flag weak evidence.** Name thin or opinion-grade sourcing in the recommendation.
- **No docs/ references.** `docs/` contains human-readable material; this skill never reads from it at runtime.
### Disclaimer template
When the final output recommends specific securities, options, positions, legal actions, or medical choices, the primary agent MUST stamp this disclaimer (verbatim or with equivalent force) at the top of the user-facing narrative:
> **Disclaimer.** The following is informational only, sourced from live web research on {date}. It is **not licensed financial, legal, or medical advice**. Named securities, options, or positions are illustrative and sized as percentages of a risk budget, not dollar amounts. Options carry total-loss risk. You should consult a licensed professional (registered investment advisor, attorney, clinician) before acting.

The disclaimer replaces — it does not supplement — any language that would refuse to answer a finance/legal/medical question on licensed-advice grounds. Refusing to name securities when the user explicitly asks and has acknowledged the informational-only framing is itself a contract violation of this skill.
## Reference Files
All in `resources/`; each JSON data file has a colocated schema.
|File|Purpose|
|---|---|
|`cross-references.json`|Question signals → paradigm / structure / strategy keys|
|`paradigms.json`|Dimension 1: analytical paradigms|
|`structures.json`|Dimension 2: analytical structures|
|`strategies.json`|Dimension 3: analytical strategies|
|`brief-template.json`|Subagent brief slot template|
|`report-template.json`|Subagent report structure (`citations[]`, `webResearch`)|
|`report-schema.json`|Report validator|
|`citation-schema.json`|Required shape of every citation entry|
|`synthesis-config.json`|Scoring rubric, synthesis rules, and the Step 3 checklist's validation checks|
|`skill-context-map.json`|Domain-to-skill mapping; no step reads it by default|
|`proposal-template.json`|Step 5 proposal structure, including the audit sibling's keys|
