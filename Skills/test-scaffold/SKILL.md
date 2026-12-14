---
name: test-scaffold
description: Generate testing infrastructure from IDPF testing domain knowledge — configs, specs and CI workflows for accessibility, chaos, contract, performance, QA and security testing. Use when the user asks to scaffold or set up testing, add accessibility, chaos, contract, performance, QA or security testing to a project, or generate test configs and CI test jobs.
type: reference
disable-model-invocation: true
version: "1.3.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-13"
license: Complete terms in LICENSE.txt
category: testing
relevantTechStack: [testing, playwright, axe-core, k6, pact, semgrep, zap, gitleaks, toxiproxy, ci, github-actions]
defaultSkill: false
copyright: "Rubrical Works (c) 2026"
---
# Test Scaffold
Generates ready-to-run test configs, specs and CI workflows from IDPF domain knowledge.
## Supported Domains
| Domain | Module | Source Framework | Key Tools | Artifacts |
|--------|--------|-----------------|-----------|-----------|
| **Accessibility** | [domains/accessibility.md](domains/accessibility.md) | `Domains/Accessibility/` | axe-core, Lighthouse | axe config, a11y specs, Lighthouse CI assertions, CI job |
| **Chaos** | [domains/chaos.md](domains/chaos.md) | `Domains/Chaos/` | Toxiproxy | experiment configs, proxy setup, abort conditions, runbooks |
| **Contract Testing** | [domains/contract-testing.md](domains/contract-testing.md) | `Domains/Contract-Testing/` | Pact | consumer/provider specs, broker config, Can-I-Deploy gate |
| **Performance** | [domains/performance.md](domains/performance.md) | `Domains/Performance/` | k6 | load test scripts, threshold configs, CI jobs |
| **QA Automation** | [domains/qa-automation.md](domains/qa-automation.md) | `Domains/QA-Automation/` | Playwright | Page Objects, fixtures, spec templates, cross-browser CI |
| **Security** | [domains/security.md](domains/security.md) | `Domains/Security/` | Semgrep, ZAP, Gitleaks | SAST/DAST/SCA configs, secret scanning, CI gates |
## Step 1: Project Detection
### 1a. Framework Detection
Check `package.json` `dependencies` and `devDependencies` in this order; first match wins. Meta-frameworks come before the library they build on (a Next.js app also depends on `react`):
1. `next` — Next.js
2. `nuxt` — Nuxt
3. `@sveltejs/kit` — SvelteKit
4. `astro` — Astro
5. `@angular/core` — Angular
6. `react` — React
7. `vue` — Vue
8. `svelte` — Svelte
No match: Vanilla/Unknown. Report: `Detected framework: {name}`
If `package.json` missing: `"No package.json found — using default configuration. Some route-specific artifacts may be generic."`
### 1b. Package Manager Detection
| Lock File | Package Manager | Install command (`{{INSTALL_CMD}}`) | Dev-install command (Step 4) |
|-----------|----------------|-------------------------------------|------------------------------|
| `package-lock.json` | npm | `npm ci` | `npm install -D` |
| `bun.lock` or `bun.lockb` | bun | `bun install --frozen-lockfile` | `bun add -d` |
| `pnpm-lock.yaml` | pnpm | `pnpm install --frozen-lockfile` | `pnpm add -D` |
| `yarn.lock` | yarn | `yarn install --immutable` (Yarn 2+), `yarn install --frozen-lockfile` (Yarn 1) | `yarn add -D` |
No lock file: npm, with `npm install` and `npm install -D`. Report: `Package manager: {name}`
### 1c. Existing Test Setup Detection
| Config File | Tool |
|-------------|------|
| `playwright.config.ts` or `playwright.config.js` | Playwright |
| `vitest.config.ts` or `vitest.config.js` | Vitest |
| `jest.config.*` | Jest |
| `cypress.config.*` | Cypress |
| `.semgrep.yml` | Semgrep (security) |
| `axe.config.js` | axe-core (accessibility) |
| `lighthouserc.json` or `.lighthouserc.*` | Lighthouse CI (accessibility) |
| `k6` scripts in `tests/perf/` | k6 (performance) |
| `pact-config.json` | Pact (contract) |
Report existing tools or `"No existing test framework detected"`. For detected tools: `"{Tool} already configured — scaffolding will extend existing setup"`
### 1d. Route/Page Discovery
| Location | Pattern |
|----------|---------|
| `src/pages/` | File-based routing (Next.js, Astro) |
| `src/routes/` | File-based routing (SvelteKit) |
| `app/` | App Router (Next.js 13+) |
| Router config files | `react-router`, `vue-router` configs |
Collect route list for domain modules needing it (accessibility, QA, security DAST).
If no routes found: `"No routes discovered — specs will use placeholder paths. Add routes later."`
### 1e. Existing Scaffolding Detection
| Check | Meaning |
|-------|---------|
| `tests/a11y/` exists | Accessibility partially scaffolded |
| `chaos/` directory exists | Chaos partially scaffolded |
| `tests/contract/` exists | Contract testing partially scaffolded |
| `tests/perf/` exists | Performance partially scaffolded |
| `tests/e2e/pages/` exists | QA Page Objects partially scaffolded |
| `.gitleaks.toml` exists | Security partially scaffolded |
Report per-domain: `"{Domain} setup detected — will extend rather than overwrite"`
## Step 2: Domain Selection
### Invocation Patterns
| User Says | Action |
|-----------|--------|
| "scaffold testing" / "set up testing" | Present domain selection |
| "scaffold all testing" | Select all 6 domains |
| "scaffold security testing" | Select security domain only |
| "scaffold a11y and security" | Select accessibility + security |
| "add performance testing" | Select performance domain only |
### Domain Selection Prompt
Build from the Supported Domains table: one numbered line per row, in table order, as `{n}. {Domain} — {Key Tools}: {Artifacts}`.
```
Available testing domains:
{one line per Supported Domains row}
Select domains (comma-separated numbers, or "all"):
```
## Step 3: Generate Artifacts
For each selected domain, read its linked module (config, spec and CI templates, manual next steps) and follow its instructions with the Step 1 context.
### Extend Rather Than Overwrite
1. **Never write over an existing path.** A missing path is written as generated.
2. **On a collision, show the planned diff and ask.** Show the diff to the merged result; ask apply or skip; write nothing until answered; list skips in Step 4 under `Skipped artifacts`.
3. **An existing `playwright.config.ts` (or `.js`) gets only `projects` merged, a `webServer` where it has none for CI, and a `use.baseURL` that reaches it.** Add module `projects` entries whose `name` is absent; change no other key except `webServer` and `use.baseURL`; every other `use` key stays. QA `smoke`, `regression` and `nightly` start no server, so when the file has no `webServer`, or one disabled in CI (e.g. `webServer: process.env.CI ? undefined : …`), add the QA module's `webServer` block (`{{START_CMD}}` on `{{PORT}}` in CI) to the rule 2 planned diff; one already serving in CI stays. QA page objects navigate relative paths (`BasePage.goto()` calls `this.page.goto(this.path)`), reaching only the `use.baseURL` server: when the file has no `use.baseURL`, or one whose port differs from the port the CI `webServer` serves (`{{PORT}}` for the QA block, else the existing `webServer`'s port; an unstated port counts as differing), add the QA `baseURL` line (`process.env.BASE_URL || (process.env.CI ? 'http://localhost:{{PORT}}' : 'http://localhost:{{DEV_PORT}}')`, CI branch on that port) to the same rule 2 planned diff; a matching one stays. If the user skips the `webServer` change, say so in Step 4; if the user skips the `baseURL` change, say so in Step 4 too.
4. **An existing workflow file** is a collision under rule 2: add jobs, never replace a job whose id exists (see Multi-Domain CI Workflow Merging).
### Placeholders
Templates mark project values as `{{TOKEN}}`: fill from Step 1, fallback only when Step 1 found nothing. `${{ … }}` (GitHub Actions) is not a token; keep it, but fill any `{{TOKEN}}` inside it.
| Token | Step 1 source | Fallback |
|-------|---------------|----------|
| `{{INSTALL_CMD}}` | 1b install command | `npm install` |
| `{{RUN_SCRIPT}}` | 1b: `npm run`, `pnpm run`, `yarn`, `bun run` | `npm run` |
| `{{BUILD_CMD}}` | `package.json` `scripts.build` — `{{RUN_SCRIPT}} build` | No `build` script: delete the step |
| `{{START_CMD}}` | `package.json` `scripts.start` — `{{RUN_SCRIPT}} start`; else `scripts.preview` — `{{RUN_SCRIPT}} preview` | Ask the user |
| `{{PORT}}` | `--port`/`-p` in the `{{START_CMD}}` script; else framework default | `3000`, reported under `Assumptions` |
| `{{DEV_CMD}}` | `package.json` `scripts.dev` — `{{RUN_SCRIPT}} dev` | `{{START_CMD}}` |
| `{{DEV_PORT}}` | `--port`/`-p` in the `dev` script; else framework default | `{{PORT}}` |
| `{{DISCOVERED_ROUTES}}` | 1d: one entry per route, shaped like the examples above the marker | Delete the marker, keep the examples, warn as in 1d |
| `{{DISCOVERED_ROUTE_TESTS}}` | 1d: one test per route, shaped like the tests above the marker | Delete the marker |
| `{{CONSUMER_NAME}}` | `package.json` `name` (this project is the consumer) | Project directory name |
| `{{PROVIDER_NAME}}` | None | Ask which API the contract covers; never invent one |
Framework default ports:
| Framework | `{{PORT}}` default | `{{DEV_PORT}}` default |
|-----------|--------------------|------------------------|
| Next.js | 3000 | 3000 |
| Nuxt | 3000 | 3000 |
| SvelteKit | 4173 | 5173 |
| Astro | 4321 | 4321 |
| Angular | 4200 | 4200 |
| React, Vue, Svelte with `vite` | 4173 | 5173 |
| Anything else | 3000 | 3000 |
**Final check:** before Step 4, no written file may contain a `{{TOKEN}}`, inside a `${{ … }}` expression or not; fill it or report it in Step 4 under `Unfilled tokens`.
## Step 4: Report Summary
```
Testing Scaffold Complete
Generated artifacts:
  {domain}: {list of files created}
  ...
Skipped artifacts:
  {path}: {why}
Declined config changes:
  {file}: {change skipped}
Assumptions:
  {token}: {value used}
Unfilled tokens:
  {file}: {token}
Packages to install:
  {dev-install command} {deduplicated list}
Next steps (manual):
  - {per-domain manual testing guidance}
```
Fill each section from Step 3; omit an empty one. `Skipped artifacts`: paths whose rule 2 planned diff was declined. `Declined config changes`: rule 3 `playwright.config` changes skipped (`webServer`, `baseURL`), each with its Next steps line below. `Assumptions`: tokens filled from their Placeholders fallback, with the value (e.g. `{{PORT}}` as `3000`). `Unfilled tokens`: each file and `{{TOKEN}}` the Final check could not fill.
If the user skipped the rule 3 `webServer` change, add under Next steps: the generated `smoke`, `regression` and `nightly` jobs need a server answering on `http://localhost:{{PORT}}`, and no server is configured for them in CI.
If the user skipped the rule 3 `baseURL` change, add under Next steps: the generated `smoke`, `regression` and `nightly` tests navigate relative to `use.baseURL`, so in CI they will not reach the server on `http://localhost:{{PORT}}` (or the existing CI `webServer`'s port) until `use.baseURL` names that port.
## Multi-Domain Package Deduplication
Deduplicate required packages across domains before reporting the install command (e.g., `@axe-core/playwright` once).
## Multi-Domain CI Workflow Merging
Offer two options:
1. **Single workflow** (`testing.yml`) — All domain jobs in one file
2. **Per-domain workflows** — Separate file per domain (e.g., `a11y.yml`, `security.yml`)
Default to single workflow unless the user specifies otherwise. Either way:
1. **Scheduled jobs go in a separate scheduled workflow.** `soak-test` (performance) and `nightly` (QA automation) never run on push or pull request: put them in `testing-scheduled.yml`, triggered by `on: schedule` (e.g. `cron: '0 2 * * *'`) and `workflow_dispatch`. All other jobs go in the push/pull-request workflow(s).
2. **Keep each job's `needs` as its module writes it.** A job and every job its `needs` names go in the same workflow file, since `needs` cannot reach across files; per-domain workflows satisfy this because each module's `needs` stay within its domain.
3. **Job ids are unique** within each workflow file, including existing jobs. On a clash, prefix the new job's id with its domain (`security-sast`) and rename it in every `needs` that names it.
## Error Handling
| Situation | Response |
|-----------|----------|
| `package.json` missing | Warn, use defaults, continue |
| No routes found | Warn, use placeholder paths, continue |
| Domain template file missing | Error for that domain, skip, continue with others |
| Existing config detected | Extend rather than overwrite (Step 3) |
| No domains selected | Error: "Select at least one domain" |
## Relationship to Other Skills
**Complementary Skills:**
- `playwright-setup` — Playwright installation and CI configuration
- `ci-cd-pipeline-design` — CI/CD pipeline architecture
- `test-writing-patterns` — Test structure and assertions
**Outside IDPF:** [resources/HOWTO.md](resources/HOWTO.md) — installing and wiring the skill into a project that does not run the IDPF framework.
