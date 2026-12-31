# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.36.0] - 2026-12-31

`diff-review` now rates a finding that depends on a particular input as `low` unless it names what produces that input, and it no longer reports as a defect a behavior that a design decision record deliberately chose. Security faults and destruction of a user's files stay `high`. The `spar-exocortex` test harness now gives a candidate the same outcome whether or not it prints, and its header documents the failure output and the default timeout.

**Upgrade notes:**
- **Re-import the skills you use from this list:** `diff-review` 1.9.0 and `spar-exocortex` 1.1.3.
- **`diff-review` may rate some findings lower than before.** A tool that acts on `impact` treats a `low` finding accordingly.
- **A `spar-exocortex` candidate that prints more than 256 MB on one case is recorded as `error`.**
- **Known issue:** `spar-exocortex` can record a wrong result as `pass`: a Python `True` matches an expected `1`, and a JavaScript Promise or `Map` matches `{}`. Earlier versions do the same (#629).

### Changed
- **`diff-review` asks a finding about input to name its source (#627).** A real file, a documented format or a tool's documented output.
- **`diff-review` respects design decision records (#627).** It reads the records listed in its brief and reports a behavior they chose as `pass`.
- **`spar-exocortex` documents its failure output and default timeout (#624).**

### Fixed
- **`spar-exocortex`: a candidate's printed output no longer turns its result into an `error` (#620).** Applies to JavaScript, TypeScript and Python candidates.

### Repository
- **The authoring check sees hook scripts run behind a wrapper with options (#622).**
- **The check's shell tokenizer is split into testable parts (#623).**
- **Development dependencies with `npm audit` advisories are updated (#628).** None were runtime dependencies.

## [0.35.0] - 2026-12-29

A new `install-obsidian` skill installs, updates or uninstalls Obsidian on Windows, macOS and Linux, and changes nothing until you ask it to. The `railway-project-setup` and `vercel-project-setup` deploy templates now install their command-line tools at an exact version, so a newly published release is not run with your deploy token until you choose it. The `spar-exocortex` test harness now explains bad arguments and unusable test case files instead of ignoring them or stopping with a stack trace.

**Upgrade notes:**
- **Re-import the skills you use from this list:** `railway-project-setup` 3.0.2, `responsibility-gate` 1.0.5, `spar-exocortex` 1.1.2 and `vercel-project-setup` 2.1.2.
- **A deploy workflow you already copied into a project does not change.** To get the pinned versions, copy the CLI install steps from the new `resources/deploy.yml`.
- **Pinned CLIs no longer update on their own.** Each skill's "CLI Version Pin" section says how to move to a newer release.
- **If you use a `VERCEL_TOKEN` secret instead of OIDC,** set it on the steps that run `vercel`, not on the job or the workflow.
- **The `spar-exocortex` harness is stricter.** An unknown argument, a flag with no value or an invalid `--timeout-ms` now stops the run with an error.

### Added
- **`install-obsidian` skill (#616).** One recommended command per platform, a dry run by default, and two confirmations before `--apply` runs anything.

### Changed
- **Railway and Vercel CLIs are pinned to exact versions (#614).** Applies to the deploy templates, configs and guides of `railway-project-setup` and `vercel-project-setup`.
- **`vercel-project-setup` keeps a newer CLI (#614).** It installs only when the CLI is missing or older, and installs it before authentication so the token is not exposed to `npm`.
- **`responsibility-gate` lists `install-obsidian` among the skills that use it (#616).**

### Fixed
- **`spar-exocortex`: the harness reports problems instead of crashing or staying silent (#612).** It covers bad arguments, unusable case files, temporary directory failures and adapters that print no result.

### Repository
- **The authoring check covers skills that ship hooks and agents through a plugin manifest (#618).**
- **`/fw-add-skill` handles the responsibility gate for skills that change a system (#617).**
- **The Semgrep job has a ten-minute limit (#611).**
- **The IDPF framework is upgraded to 0.133.0.**

## [0.34.0] - 2026-12-26

The GitHub Actions deploy templates in `digitalocean-app-setup`, `railway-project-setup` and `vercel-project-setup` now pin every action to the exact commit of a release, so a moved tag cannot change what runs with your deploy credentials. The DigitalOcean and Vercel guides also say to pin the optional actions that receive your token. If you scan your project with Semgrep, imported copies of `mermaid-uml`, `beginner-testing` and `spar-exocortex` no longer raise findings for code that is intended, and each exception states its reason.

**Upgrade notes:**
- **Re-import the skills you use from this list:** `beginner-testing` 1.1.1, `digitalocean-app-setup` 2.1.1, `mermaid-uml` 1.2.1, `railway-project-setup` 3.0.1, `spar-exocortex` 1.1.1 and `vercel-project-setup` 2.1.1.
- **A deploy workflow you already copied into a project does not change.** To get the pins, copy the `uses:` lines from the new `resources/deploy.yml`.
- **Pinned actions no longer pick up new releases on their own.** Update the commit and its version comment together, by hand or with a tool such as Dependabot.
- **Diagram viewers that `mermaid-uml` already wrote keep the Semgrep finding.** Generate them again from the new template to clear it.

### Changed
- **Deploy templates pin their actions to commit SHAs (#609).** Applies to `digitalocean-app-setup`, `railway-project-setup` and `vercel-project-setup`; each pin names its release in a comment.
- **Guidance on keeping the pins (#609, #610).** `digitalocean-app-setup` and `vercel-project-setup` say to keep a pin whose release is under the configured tag, and to pin the `doctl` action and the third-party Vercel action before using them.

### Fixed
- **`mermaid-uml`: the viewer template no longer raises Semgrep's `var-in-script-tag` (#608).** The suppression ships in the template, so importing the skill again no longer drops it.
- **`beginner-testing` and `spar-exocortex`: intended code no longer raises Semgrep findings (#609).** Each suppression names its rule and its reason.

### Repository
- **Semgrep scans `Skills/` on every pull request to `main` and once a week (#609).** `/prepare-release` stops when the scan failed or never ran.
- **A test rejects a `nosemgrep` comment in `Skills/` that names no rule or gives no reason (#609).**
- **The skill count badge in `README-DIST.md` is correct again.**

## [0.33.0] - 2026-12-26

New `docker-development` and `desktop-app-sandbox-e2e` skills cover writing Dockerfiles and Compose files, and testing a desktop app end to end against its real packaged binary. The platform, database, testing and analysis skills listed below were audited against current releases and practice, so they drop removed commands, retired runtimes and outdated advice. `diff-review` findings can now list every other place a problem occurs, and `json-validator` handles the newer JSON Schema drafts and checks `format` constraints.

**Upgrade notes:**
- **`docker-development` 1.0.0 and `desktop-app-sandbox-e2e` 1.1.0 are new.** Import them to use them.
- **Re-import every skill you use from the lists below;** all changed with a new version.
- **Major versions, so read the new `SKILL.md` before relying on old habits:** `engage-prism` 2.0.0, `error-handling-patterns` 2.0.0, `test-writing-patterns` 2.0.0, `playwright-setup` 3.0.0, `postgresql-integration` 3.0.0 and `railway-project-setup` 3.0.0.
- **`engage-prism` no longer defaults its subagents to `opus`.** With no `--model`, they follow Claude Code's own subagent model order; pass `--model opus` for the old behavior.
- **`json-validator` 1.1.1 installs with `npm install ajv@^8 ajv-formats` and states Node 24+.**
- **`railway-project-setup` moves from Nixpacks and `railway.toml` to Railpack and `.railway/railway.ts`.**
- **`postgresql-integration` recommends psycopg 3 over psycopg2 and changed keys in its config file.**

### Added
- **`docker-development` skill (#586).** Base-image and tag choice, multi-stage layout, BuildKit cache and secret mounts, development versus production Compose files, and DevContainer wiring.
- **`desktop-app-sandbox-e2e` skill (#591, #592).** A test-mode data directory, a launch helper, fixture factories, fakes for external CLIs and user-perspective test rules.
- **`diff-review` 1.8.0: `sites` on a finding (#603, #605).** An optional array of the other `{file, line}` places the same problem occurs.

### Changed
- **Platform setup skills:** `digitalocean-app-setup` 2.1.0, `railway-project-setup` 3.0.0, `render-project-setup` 2.1.0, `ci-cd-pipeline-design` 1.1.0, `electron-cross-build` 1.2.0 (#358, #361, #362, #367, #604).
- **Web, data and database skills:** `astro-development` 1.1.0, `flask-setup` 2.1.0, `sinatra-setup` 2.1.0, `i18n-setup` 2.1.0, `mermaid-uml` 1.2.0, `postgresql-integration` 3.0.0, `sqlite-integration` 2.1.0 (#356, #365, #368, #370, #599, #600, #602).
- **Testing and quality skills:** `anti-pattern-analysis` 1.1.0, `beginner-testing` 1.1.0, `common-errors` 1.1.0, `error-handling-patterns` 2.0.0, `playwright-setup` 3.0.0, `property-based-testing` 1.1.0, `tdd-refactor-coverage-audit` 1.7.0, `test-writing-patterns` 2.0.0 (#355, #357, #360, #366, #593, #596, #597, #598).
- **Analysis skills:** `codebase-analysis` 1.2.0, `engage-exocortex` 2.1.0, `engage-prism` 2.0.0, `spar-exocortex` 1.1.0, `json-validator` 1.1.1 (#359, #364, #369, #594, #595).
- **`/fw-add-skill` (#587).** Interviews for the skill's content, writes it before shipping and files a reviewable tracking issue.

### Fixed
- **`install-go` 1.0.1 (#585).** The golangci-lint install works and the PATH line is correct, because `go env GOPATH` now runs only once `go` can be found.
- **`json-validator` with a `~` in the schema path (#590).** A local `$ref` resolves instead of returning ERROR.
- **New-skill placeholder test (#588, #589)** no longer passes over an unfilled placeholder.
- **`/fw-update-skill` and `/fw-add-skill` (#582, #583).** An audit issue with no review hash no longer stops at the review gate, and both commands link their issue to the branch tracker.
- **`/minimize-files` (#584).** Its size-limit table matches what the validator enforces.

### Repository
- **The `fw-` skill commands follow the workflow rules (#601).**
- **The `provider-cli-invocation` audit pattern no longer matches ordinary prose (#279).**
- **The branch diff review was skipped for this release** (`--skip-review`).

## [0.32.0] - 2026-12-20

A new `install-rust` skill installs the Rust toolchain through rustup the same guided, dry-run-first way `install-node` installs Node, and `install-node` itself can now switch an existing install to a supported version and set up a version manager on every platform. The three mobile setup skills validate the tool-root path before their first check and show detected folders beside the question. `json-validator` no longer reports a pass for work it did not do, and `playwright-explorer`'s error recovery and connection handling are hardened. Skills now state the Node minimum their CI actually runs.

**Upgrade notes:**
- **`install-rust` 1.0.0 is new.** Import it to install or update the Rust toolchain.
- **`install-node` moved 2.0.0 → 2.3.0 and `responsibility-gate` moved 1.0.3 → 1.0.4, so re-import both to pick this up.**
- **`json-validator` stays at 1.0.1, but its `scripts/validate.js` changed, so re-import to pick this up.** A schema that uses `format` is now reported as `UNCHECKED` with exit 1 when `ajv-formats` is not installed, instead of a silent PASS. A file that is not valid JSON, or whose `$schema` is not a string, is now an ERROR result (exit 1). A single file without a `$schema` is reported as SKIPPED.
- **`playwright-explorer` stays at 1.0.6, but its `lib/` changed, so re-import to pick this up.** Copy the whole `lib/` directory.
- **The mobile setup skills, `playwright-setup` and the skills whose stated Node minimum moved to 24+ changed their instructions without a version bump;** re-import them to read the current text.

### Added
- **`install-rust` skill (#567).** Detects existing rustc, cargo and rustup; dry-run by default; responsibility acknowledgement before any execution path.
- **`/fw-update-skill` (#568).** Applies `/fw-audit-skills` findings to one skill in place and ships it release-ready.

### Changed
- **`install-node` (#363, #531, #532).** Switches an existing install to a supported Node version, reads a project's `.node-version` as the target, and installs nvm on Linux and macOS and nvm-windows on Windows.
- **Node versions have one source (#530, #558, #560).** Workflows, the `install-node` configuration and skills' stated minimums agree, and `playwright-setup` no longer states a floor of 18 or CI on Node 20.
- **Tool-root handling in `godot-mobile-setup`, `react-native-android-setup` and `mobile-emulator-setup` (#562–#565).** The path is validated before the first check, a detected `ANDROID_HOME`, `JAVA_HOME` or editor folder is shown beside the question without pre-filling it, an answers-file tool root is read and confirmed, and `MAESTRO_OPTS` is quoted so a tool root containing a space works.
- **`/fw-add-skill` (#566, #569, #573).** Applies the tool-root learnings, records interview answers on the tracking issue before the review step, and puts back other skills' `.min-mirror` copies that its copy helpers touch.
- **Release-notes scripts live in `scripts/release/` (#458)** instead of force-tracked hub copies.
- **`check-skill-structure` and the packaging scripts (#549, #550, #554, #555).** Required-file findings keep their `Skills/<dir>/` prefix, an unknown finding severity is rejected, `build-skill-packages --out` handles repeated `--out` and a private staging directory, and `check-skill-authoring` no longer drops skills silently.
- **`/fw-update-skill` and the mirror (#574).** Restores only the mirror paths the copy helpers changed.

### Fixed
- **`json-validator` no longer passes work it did not do (#577, #578).** Format constraints, invalid JSON and a non-string `$schema` are reported rather than skipped, and a leading UTF-8 BOM is tolerated.
- **`playwright-explorer` error handling (#551, #552, #553, #579).** `cleanupOnError` continues past a failed unlink and ignores a missing temp directory, `connectToCDP` closes the browser on failure and accepts `ws://` endpoints, `errorMessage`, `withTimeout` and `resolveSelector` no longer mask errors, and `handlePageCrash` redacts URLs and tolerates a missing event.
- **Verify step covers a skill's own tests (#572)** under `Skills/<name>/tests/`.
- **Stale `.min-mirror` copies (#571, #575, #576).** The three mobile setup mirrors match their sources, `.bak`, `.mmd` and `.html` resources check out as LF on Windows, and the stray `paradigms.json.bak` is no longer packaged.

### Repository
- **Test that every gated skill is in the responsibility-gate audit table (#570).**
- **The branch diff review was skipped for this release** (`--skip-review`). The review recorded on 2026-12-20 filed #577–#579, which are fixed; it predates those fixes, and no review ran on the final tree. Its report is `Construction/Code-Reviews/2026-12-20-report.md`.

## [0.31.0] - 2026-12-15

A new `install-go` skill installs the Go toolchain and golangci-lint the same guided way `install-node` installs Node: it detects what is already there, recommends one vetted command per platform, runs as a dry run by default and asks for an explicit acknowledgement before it executes anything. `playwright-explorer` no longer leaves a launched browser running when a connection fails, and its error-recovery cleanup still removes temp files when closing the browser throws. Every package now carries the same bytes whichever platform built it.

**Upgrade notes:**
- **`install-go` 1.0.0 is new.** Import it to install or update Go and golangci-lint.
- **`playwright-explorer` moved 1.0.5 → 1.0.6, so re-import to pick this up.** Copy the whole `lib/` directory: `nl-interaction.js` now requires `./error-message.js`.
- **`engage-exocortex` now ships `resources/retired/2026-05-16/MAPPING.md`**, the retired-catalog mapping its archive refers to, which earlier packages left out. Its version is unchanged.

### Added
- **`install-go` skill (#542).** Detects existing Go, golangci-lint and version managers; dry-run by default; responsibility acknowledgement before any execution path.

### Changed
- **`/fw-add-skill` covers the whole skill-addition lifecycle (#538, #540, #541, #543, #544, #545, #547).** It files and reviews a tracking issue before generating files, commits the skill, runs the shipping steps itself (minimize, package, registry, keywords, manifest, MAINTENANCE.md and classification rows), restores what it wrote if a step fails, and moves the tracking issue to In review. `/fw-edit-skill` is retired (#539).
- **`/fw-audit-skills` (#533–#537).** Its deterministic checks run in a checker script, its currency-analyst prompt states requirements, it says where the issue body is written, it no longer names a tool the harness does not provide, and `skill-requirements.json` matches the judgment rules it actually dispatches.
- **`playwright-explorer` (#525, #526, #527).** `connectToURL` closes the browser when a later step fails; `cleanupOnError` removes temp files even when `browser.close()` throws; `nl-interaction.js` uses the shared `errorMessage`.

### Fixed
- **Packages are byte-identical across platforms (#548).** `.gitattributes` keeps `*.txt` as LF so a Windows checkout packages the same `LICENSE.txt` bytes as Linux, and the packaging tests build into a scratch directory instead of rewriting committed packages. Packages that earlier carried CRLF resource files were rebuilt from the LF sources.

### Repository
- **Branch diff review ran for this release** (base `origin/main`, 7 files): no high findings; the four introduced medium findings and the pre-existing ones are filed as #549–#555, and the full list is in `Construction/Code-Reviews/2026-12-15-report.md`.

## [0.30.0] - 2026-12-14

`playwright-explorer` was hardened across its DOM reading, error reporting and URL handling, and `test-scaffold`'s generated security gates now follow their tools' own severities. A failed connection or `goto` no longer echoes URL credentials or query values, and a thrown non-Error value now yields a readable message instead of crashing a catch block. The skill-management scripts share one `SKILL.md` frontmatter parser and report clearer errors.

**Upgrade notes:**
- **`playwright-explorer` moved 1.0.3 → 1.0.5, so re-import to pick this up.** Its `lib/` gains `error-message.js` and `redact-url.js`; `browser-connection.js`, `dom-reader.js`, `error-recovery.js`, `detect-components.js`, `session-lifecycle.js`, `auto-install.js` and `nl-interaction.js` now require them, so copy the whole `lib/` directory rather than single files.
- **`test-scaffold` moved 1.1.0 → 1.3.0, so re-import to pick this up.** Regenerate the `sca` and `sast` jobs: each now gates on the severity levels its tool reports, and the `sast` job no longer fails on medium or low Semgrep findings.

### Added
- **`playwright-explorer` `lib/error-message.js` (#520, #523) and `lib/redact-url.js` (#521).** `errorMessage` gives a caught value's message, non-empty for an Error, a string or `undefined`; `redactUrl` and `redactUrlsIn` replace URL credentials and query values before a URL reaches an error message.
- **`mirror-lib-parity.test.js` (#524)** fails when a file in `Skills/playwright-explorer/lib/` is missing from, or differs from, its minimized mirror copy.

### Changed
- **`playwright-explorer` DOM reading (#503, #508, #514, #515).** `readDOM` reports every ARIA landmark role, including the ARIA 1.2 and 1.3 roles and `doc-*` and `graphics-*` tokens, and decides a role by the first recognized token; hidden, disabled-by-ancestor and box-less elements are no longer reported as interactive; a `header` inside a `main` or `region` container is no longer reported as a banner.
- **`playwright-explorer` error reporting (#509, #516, #517, #518, #520, #521, #523).** A `goto` report and error redact URL credentials, query values and the fragment, including for scheme-less and normalized URLs; every `resolveSelector` failure has one shape, with ranked text suggestions kept ahead of unranked matches (#504); and the connection, DOM-reader, recovery, component-detection, session and install modules no longer read `err.message` unguarded.
- **`test-scaffold` (#512, #519, #522).** Generated-output defects left after the earlier audit are fixed, the `sca` and `sast` gates align with their tools' severities, and the generated `sast` job gates with `jq` on `extra.severity` so only the gate's `failOn` levels fail it.
- **Skill-management scripts (#505, #506, #507, #510).** `build-skills-manifest.js`, `validate-skill-category.js` and `check-skill-authoring.js` read `SKILL.md` frontmatter through one shared parser; an unparseable existing `SKILLS-manifest.json` fails the build instead of being overwritten; the authoring checker validates its baseline shape; and framework scripts and `playwright-explorer` document exit codes and JSDoc and run under `use strict`.

### Repository
- **Branch diff review ran for this release** (base `origin/main`, 13 files): no high findings; the three introduced medium findings are filed as #525–#527, and the remaining findings are in `Construction/Code-Reviews/2026-12-14-report.md`.

## [0.29.0] - 2026-12-13

`test-scaffold` and `vercel-project-setup` were audited against current tooling and updated. `test-scaffold`'s generated DAST job now fails on every High-risk ZAP rule. Its Playwright jobs get a server and a `baseURL` when they are merged into an existing config. `vercel-project-setup` now targets the current Vercel action and OIDC. `playwright-explorer` no longer echoes filled values and returns structured errors, `diff-review` checks finding titles against their length limit, and skills are now checked against authoring best practices when they are added, edited, audited, tested in CI and released.

**Upgrade notes:**
- **`test-scaffold` moved 1.0.0 → 1.1.0, so re-import to pick this up.** Regenerate the `dast` job's `.zap/rules.tsv`: it now FAILs every High-risk release and beta ZAP rule, plus the mixed-risk rules 10032 and 20020 as whole rules.
- **`vercel-project-setup` moved 2.0.0 → 2.1.0, so re-import to pick this up.** Its config schema now requires `store` on credential entries.
- **`playwright-explorer` moved 1.0.2 → 1.0.3.** Fill and type reports give the value's length instead of the value.
- **`diff-review` moved 1.6.0 → 1.7.0**, and **`responsibility-gate` moved 1.0.2 → 1.0.3**, which now names `/fw-audit-skills` instead of the retired `/skill-validate`.

### Added
- **Skill authoring best practices are enforced (#385).** `check-skill-authoring.js` checks every skill when it is added, edited, audited, tested in CI and released, against a baseline of known violations; it now parses frontmatter with js-yaml (#491) and reads multi-line plain descriptions (#490).
- **A repository test for skill distribution readiness (#384)** checks that every skill has a matching package and registry entry.
- **`diff-review` checks every finding title against the 120-character limit before writing its findings (#492).**

### Changed
- **`test-scaffold` audit (#371).** Generated workflows use current action versions, and Lighthouse limits are Lighthouse CI assertions in `lighthouserc.json` (Lighthouse 12 removed budget files); the `dast` job fails on ZAP findings, and the contract provider is built before it starts. The ZAP rules file lists every High-risk rule (#500) and states how each mixed-risk rule is treated, citing ZAP's plugin-id matching (#501). An existing `playwright.config` gets a CI `webServer` (#499) and a matching `use.baseURL` (#502) through the planned diff.
- **`vercel-project-setup` audit (#372).** Updated for the v42 action, OIDC and repository variables (#495); the config schema requires `store` on credential entries and describes `ciAuth` and `workflowActions` (#496), and the `deploy.yml` example follows the configured action pin (#497).
- **`playwright-explorer` hardening (#428).** The interactive inventory keeps native controls and widget roles only, decided by the first recognized ARIA role; text suggestions are ranked; a null or invalid intent returns a structured error; `type` is documented as an alias of `fill`.
- **`/fw-audit-skills` updates a skill's open audit issue instead of filing a duplicate (#493)**, never overwrites kept sections after a failed read (#494), and dates carried findings from the audit that raised them (#498).

### Removed
- **The `/skill-validate` command (#386).** Its checks are covered by the authoring checker, the distribution-readiness test and `/fw-audit-skills`.

### Repository
- **Deploy workflows hardened (#409–#412):** `deploy-dist.yml` runs with `contents: read`, drops an overwritten metadata copy and consolidates version injection; `deploy-skill.yml` uses the repository packager; both gain low-severity robustness fixes.
- **`build-skills-manifest.js --check` reports `hostSetup` config warnings (#401).**
- **Branch diff review ran for this release** (base `origin/main`, 6 files): no high findings; the medium and low findings are filed as #503–#510.

## [0.28.0] - 2026-12-06

A new `mermaid-cli-setup` skill installs the official Mermaid CLI (`mmdc`) safely. It detects an existing install, prints the command without running it by default, and verifies an install by rendering a sample diagram. `mermaid-uml` can now check each diagram's syntax with `mmdc` when it is installed, and saves a rendered SVG beside the diagram when the check passes. `diff-review` findings can now carry a short plain-language title, so a merge comment or filed issue reads as a sentence instead of a criterion id.

**Upgrade notes:**
- **New skill: `mermaid-cli-setup` 1.0.1** (`invokable`). Dry-run by default; `--apply` asks two separate confirmations before installing anything, and `--verify` only checks an existing `mmdc`.
- **`mermaid-uml` moved 1.0.0 → 1.1.0, so re-import to pick this up.** The syntax check is optional and is skipped, never reported as passed, when `mmdc` is not on `PATH`.
- **`diff-review` moved 1.5.0 → 1.6.0, so re-import to pick this up.** Findings may carry an optional `title`; consumers that ignore unknown fields are unaffected.
- **`responsibility-gate` moved 1.0.1 → 1.0.2.** Its in-scope audit now lists `mermaid-cli-setup`.

### Added
- **`mermaid-cli-setup` skill (#482).** Detects `mmdc` and its version, routes a missing or too-old Node to `install-node`, and covers the common Chromium download, Linux shared-library and sandbox failures. Upstream sources for the `-p` option and the sandbox errors are cited (#484).
- **`mermaid-uml` optional syntax check (#481).** Each diagram is checked with `mmdc`; the result is reported as passed, failed (quoting `mmdc`'s error) or skipped, and an `.svg` is written only on a pass. The claim that `mmdc` 12.2.0 uses Mermaid 12 now cites its `package.json` (#486).
- **`diff-review` optional per-finding `title` (#483).**

### Fixed
- **`mermaid-uml` 1.1.0 shipped without its Syntax Check section (#485).** The version, the minimized copy and the package were not updated after #481; all three now carry it.

### Repository
- **`/prepare-release` rebuilds `skill-registry.json` after `package.json` is bumped (#479)**, so the registry's version matches the release. The hub-side cause is filed upstream as `rubrical-worker/idpf-praxis-dev#4327`.
- **Branch diff review skipped for this release (`--skip-review`).**

## [0.27.0] - 2026-12-04

A new `mermaid-uml` skill draws UML diagrams as Mermaid on request. It writes a Markdown file that renders on GitHub and a companion HTML page that renders the same diagram in any browser. It tells you when a diagram is approximated and declines types Mermaid cannot draw. `diff-review` findings can now carry an optional impact level, and files with no enclosing function no longer use up the read budget. `playwright-explorer` now picks the element a description names more reliably on real pages.

**Upgrade notes:**
- **New skill: `mermaid-uml` 1.0.0** (`invokable`). The HTML viewer loads Mermaid 12 from a CDN, so viewing it needs an internet connection.
- **`diff-review` moved 1.3.0 → 1.5.0, so re-import to pick this up.** Findings may carry an optional `impact` field (`low`, `normal`, `high`); consumers that ignore unknown fields are unaffected.
- **`playwright-explorer` moved 1.0.1 → 1.0.2.** Selector matching and DOM reading fixes; re-import to pick this up.

### Added
- **`mermaid-uml` skill (#436).** Sequence, class, state and use case diagrams are drawn natively. Activity, interaction overview, component, deployment, package and object diagrams are drawn as named approximations. Timing, communication, composite structure and profile diagrams are declined. Large subjects are split into an overview and detail diagrams.
- **`diff-review` optional per-finding `impact` field (#435).**

### Changed
- **`diff-review` reads a file with no enclosing function hunk-only and counts it at hunk lines (#420)**, so non-code files no longer overrun the read budget; `lineCountBasis` records `mixed` and `hunk-only`.

### Fixed
- **`playwright-explorer` `data-testid` matching (#452–#455, #457).** It used to accept a partial or substring match; it now matches whole words, case-insensitively, including camelCase and dotted test IDs.
- **`playwright-explorer` role and text strategies (#424, #450, #451, #456).** They used to take the first partial match and could inject page text into a selector; they now prefer whole-word matches and quote page text safely.
- **`playwright-explorer` `resolveSelector`, `extractVisibleText` and `executeAction` (#423, #425, #426, #438, #443, #444, #448, #449).** Empty test IDs no longer resolve, nested text is no longer repeated, text in hidden parents is handled correctly, and the DOM is re-read after an action.
- **`playwright-explorer` `detectSystemDeps` and `detectStaleBrowsers` threw on missing output (#427).**
- **`mermaid-uml` viewer did not round-trip a label containing `<\/` or `<\!--` (#439).**

### Repository
- **Hub upgraded from v0.122.0 to v0.126.0.**
- **The hub-path guard in `tests/workflows/deploy-dist-tracked-paths.test.js` parses JavaScript with espree (#468)** and resolves every candidate path through one resolver (#476). Follow-up fixes: #459–#464, #469, #470, #472, #477.
- **The repository owns its release-notes scripts (#458, #282)**; `update-release-notes.js` no longer publishes a credentialed origin URL and stops retrying unrecoverable errors (#429, #430, #445), and `exec.js` keeps non-timeout failures distinct (#431).
- **Test infrastructure:** Jest ignores `.tmp-wt-*` worktrees (#446), `npm test` no longer rewrites tracked `.min-mirror/` files (#447), and registry checksums are checked against every package (#440).
- **Branch diff review skipped for this release (`--skip-review`).**

## [0.26.0] - 2026-11-24

`diff-review` now reads each changed function in full, together with its callers in the same file, so it judges logic in context instead of only the changed lines. It also adds criteria for inconsistencies across call sites, partial failures, races and calls that have no time limit, and it no longer passes a review whose findings describe a defect. `playwright-explorer` now reads the DOM and resolves natural-language selectors on real pages: its page callbacks no longer expect an argument Playwright never passes, and the stale-browser status line is reported correctly. The distribution and single-skill deploy workflows are also hardened against script injection and against building or tagging the wrong commit.

**Upgrade notes:**
- **`diff-review` moved 1.2.0 → 1.3.0, so re-import to pick this up.** Reviews read more of each changed file and can raise findings under the new criteria, so a range that passed before may now get `warn` or `fail`.
- **`playwright-explorer` moved 1.0.0 → 1.0.1.** DOM reads and selector lookups that returned nothing on a live page now work; re-import to pick this up.

### Added
- **`diff-review` criteria for cross-site inconsistency, partial failure, races and time-bound calls (#417).**

### Changed
- **`diff-review` reads each changed function whole, plus its same-file callers (#414).**
- **A defect the `diff-review` reviewer describes is never a pass; `error-path-outcome` covers unhandled failures (#415).**

### Fixed
- **`playwright-explorer` page callbacks expected a `document` argument Playwright never passes (#418)**, so DOM reads failed and natural-language selector lookups never found anything. A live test drives the fix on a real Chromium page (#421).
- **`playwright-explorer` printed "✗ Browser Version: not installed" when the stale-browser check passed (#419).**
- **`playwright-explorer` page callbacks threw `cov_… is not defined` under Jest coverage (#422)**, which failed the release coverage gate; a test now fails if a callback lacks the coverage-ignore hint.
- **Deploy workflows expanded `workflow_dispatch` inputs and step outputs inline into shell (#406).**
- **`deploy-skill.yml` dispatch runs built the release asset from the dispatching branch rather than the skill tag (#407).**
- **`deploy-dist.yml` re-runs of an existing version left the tag on the old commit (#408).**

### Repository
- **Hub upgraded from v0.120.0 to v0.122.0.**
- **Charter scope now includes filing framework defects and enhancements found here to idpf-praxis-dev.**
- **Branch diff review recorded** in `.code-review-manifest.json` and `Construction/Code-Reviews/2026-11-24-report.md`; findings are tracked in #423–#432.

## [0.25.1] - 2026-11-20

This release publishes the skills from v0.25.0, which was tagged but never reached the distribution repository. The deploy workflows now run on the same Node version as CI, so the distribution deploy and individual skill releases install their dependencies again. No skill content changed.

**Upgrade notes:**
- **No skill changes.** Every skill and package is identical to v0.25.0; this is the first release that actually publishes them.

### Fixed
- **Distribution and individual-skill deploys failed at `npm ci` (#403).** `deploy-dist.yml` and `deploy-skill.yml` ran Node 20, whose npm rejects the lock file written for the v0.25.0 dependency overrides. Both now run Node 24, matching Skill CI, and `tests/workflows/deploy-node-major-matches-ci.test.js` fails if a deploy workflow drifts from Skill CI's Node major.

### Repository
- **Branch diff review recorded** in `.code-review-manifest.json`; pre-existing findings in the two deploy workflows are tracked in #406–#412.
- **`Inception/` lifecycle documents are now tracked.**

## [0.25.0] - 2026-11-20

Two new host-setup skills prepare a machine for mobile game development. `godot-mobile-setup` installs the Godot editor build for GDScript or C#, its matching export templates and, for Android, the JDK, SDK, build tools and NDK, and points the editor at them. `mobile-emulator-setup` installs the Android emulator and a system image, creates a virtual device under a folder you choose and checks that it boots, and on macOS reports whether an iOS Simulator is ready. Both were installed end to end on Windows before release, so their Windows steps are marked verified. The skill catalog now also publishes each setup skill's host questions and supported operating systems, so a project template can pick the right setup skill without reading its files.

**Upgrade notes:**
- **Two new skills: `godot-mobile-setup` 1.1.0 and `mobile-emulator-setup` 1.0.0.** Both are `invokable` and need an absolute tool root you choose; neither has a default location. Admin steps (JDK, .NET SDK, emulator hardware acceleration) run from an elevated shell, and macOS and Linux steps are declared but not yet verified on a host.
- **`godot-mobile-setup` installs .NET SDK 11 on Windows for C# projects.** .NET 8 and 9 reached end of support on 2026-11-10; the check still accepts any SDK at major 9 or later.
- **`react-native-android-setup` moved 1.0.0 → 1.1.0** for its catalog metadata; its instructions are unchanged.
- **`SKILLS-manifest.json` entries may carry a `hostSetup` object** (`hostKeys`, `automates`, `leavesToUser`, `os`). It is optional and appears only on setup skills that declare it; consumers that ignore unknown fields are unaffected.

### Added
- **`godot-mobile-setup` skill (#395).** Checks and sets up the Godot 4.7 editor (standard or .NET build), export templates in self-contained editor mode, and for Android the JDK 17, Android SDK packages, environment variables and the editor's Java and Android SDK paths, with a responsibility gate, per-step consent, a separate admin phase and a headless verification.
- **`mobile-emulator-setup` skill (#398).** Android emulator, system image and one AVD kept under the tool root (`ANDROID_AVD_HOME`), Windows Hypervisor Platform or KVM acceleration in an admin phase, and a headless boot confirmed by `sys.boot_completed`; on macOS it reports Xcode and iOS Simulator runtimes without installing them.
- **Host-setup metadata in the skill catalog (#394).** `SKILLS-manifest-schema.json` gains an optional `hostSetup` entry, and `build-skills-manifest.js` copies it from a skill's `resources/<skill>.config.json`. `react-native-android-setup`, `godot-mobile-setup` and `mobile-emulator-setup` declare it.

### Changed
- **`godot-mobile-setup` Windows fixes from its first install (#395, QA #396).** Editor checks run the `_console` binary (the GUI binary returns no output or exit code); SDK package ids use `/`, which the cmdline-tools 23.0 wrapper needs on Windows; the cmdline-tools check uses `--list_installed`; and the Windows package install no longer lists `cmdline-tools/latest`, which made the install fail over its own running tools.
- **Windows entries of `godot-mobile-setup` and `mobile-emulator-setup` are `verified` (QA #396, #399).** Each skill's `source.evidence` records the run and which entries were verified by their checks on an existing install.

### Fixed
- **`npm audit` failed the verification sweep on moderate `glob` and `minimatch` advisories (#397).** Range-scoped overrides lift only the vulnerable versions (GHSA-3g3m-2fjr-6pw4, GHSA-g3hv-75wg-m249) pulled in by jest, archiver and eslint.

### Repository
- **On-demand host-run harnesses (QA #396, #399).** `Skills/godot-mobile-setup/tests/host-run/` and `Skills/mobile-emulator-setup/tests/host-run/` run a profile's Windows commands into a scratch tool root, save and restore user environment variables, and write per-item evidence. They are test infrastructure and are not packaged.
- **Hub upgraded from v0.113.0 to v0.120.0**, with `@framework-script` headers synced, the announce ledger untracked, and the ci-status-check and semgrep-sast extension recipes installed.
- **Branch diff review recorded** in `.code-review-manifest.json`; findings in the repository-owned manifest builder are tracked in #401.

## [0.24.0] - 2026-10-28

`diff-review` now asks whether changed logic is correct, not only whether a diff is in scope, tested and tidy. Five new criteria catch a failure reported as success, edge-case input such as CRLF line endings or git-quoted paths, a path from external input that escapes its root, a write that overwrites another feature's state, and an assumption about an external tool that nothing in the change checks. Each has a worked example in the skill's HOWTO. Every packaged skill is now checked against its source before release, so a package cannot ship older instructions under a newer version number. No other skill's content changed.

**Upgrade notes:**
- **`diff-review` moved 1.1.0 → 1.2.0, so re-import to pick this up.** The findings document schema is unchanged, so existing consumers keep validating; a reviewer now evaluates 14 criteria instead of 9 and emits at least one finding for each.
- **Two of the new criteria fail a review.** `error-path-outcome` and `path-containment` carry `fail` severity, so a range that trips either now gets a `fail` verdict; `edge-input`, `state-composition` and `external-contract` are `warn`. The read budget caps (`filesReadInFull` 20, `diffLinesReadInFull` 1500) are unchanged.

### Added
- **Correctness criteria in `diff-review` (#389).** `review-criteria.json` adds `error-path-outcome`, `edge-input`, `path-containment`, `state-composition` and `external-contract`, each with a check and an evidence rule. `resources/HOWTO.md` gains a Correctness Criteria Examples section with a short diff and the resulting finding for each, and the original worked example covers all 14 criteria. A race and stale-async criterion was considered and deferred: one diff rarely shows the concurrent writer or the stale read.

### Repository
- **Packaged skills are tested against their sources (#391).** `build-skill-packages.js` packages `SKILL.md` and `resources/` from `.min-mirror/`, so a source edit packaged without a mirror refresh shipped the previous text, which is how the first `diff-review` 1.2.0 package carried a 1.1.0 `SKILL.md` before it was rebuilt (#389). `tests/skills/packaged-skill-sources.test.js` now requires unminimized skills to package byte-identical to source and minimized skills to keep their source `name`, `version` and `lastUpdated`, with fixture zips proving the check rejects a stale package. The zip reader is shared in `tests/helpers/zip-entry.js`.
- **`/fw-audit-skills` keeps an audit manifest (#373).** Step 5a records each audited skill in `.claude/local-metadata/skill-audit-manifest.json`, validated by a schema: when it was audited, at which skill version, in which mode, the structural and currency results, and the issues and documents that hold its findings. Dry runs are marked and record no issues.
- **`/fw-audit-skills` issue bodies are fuller (#374).** The Step 5 template describes each finding by kind and adds Motivation, Scope and standard regression-test, version-bump and re-fetch acceptance criteria.
- **The CI-gate contract test accepts `--sha` (#390).** The hub's post-merge gate in `/prepare-release` scopes `wait-for-ci.js` by commit, which idpf-praxis-dev#3312 made an accepted scope beside `--branch`; the test predicate now agrees and still rejects an unscoped call.
- **Dependencies.** `fast-uri` 3.1.8 → 3.1.9 (#388), and a project `.npmrc` sets a 7-day minimum release age for installs.
- **Hub upgraded from v0.108.0 to v0.113.0.** The retired `domain-entities.json` is removed, `@framework-script` headers are synced, and code-review output for this release is recorded in `.code-review-manifest.json`.

## [0.23.2] - 2026-10-18

Files extracted from a skill package now carry a real date instead of 2020-01-01. Every file in a package is dated by the last commit to that skill's `SKILL.md`, so a skill last edited in April reads as April once installed. Packages stay reproducible: rebuilding unchanged sources produces the same bytes, so a package's checksum still changes only when its content does. No skill's content changed in this release.

**Upgrade notes:**
- **Every package's checksum changes once in this release**, because every package's file dates moved off 2020-01-01. A consumer that detects updates by checksum (idpf-praxis-dev's `/fw-import-skills --update`) will see all skills as updated one time even though their content is unchanged; re-importing is safe. From the next release on, checksums change only with content.
- **Zip dates carry no timezone.** They are written in UTC, so extracted files can show a time offset from local time by your UTC offset; the day is correct.

### Fixed
- **Packaged skills stamped every file 2020-01-01 (#381).** The fixed date was chosen in #317 to keep rebuilds byte-identical, but consumers extracted it as every file's modification date. `build-skill-packages.js` now stamps each package with the last commit time of the source `Skills/<name>/SKILL.md`. Minimization passes rewrite only `.min-mirror/`, so they never move the date. `README-DIST.md` documents the policy.

### Repository
- **Skill CI fetches full git history.** The package-date tests compare commit times per path, which a depth-1 checkout collapses to one commit.
- **Skill CI runs on each matrix OS.** `runs-on` was pinned to `ubuntu-latest`, so the Windows and macOS matrix jobs had been running on Ubuntu. Each job now runs on its own runner, with steps defaulting to `bash`.

## [0.23.1] - 2026-10-18

The `diff-review` skill's contract is corrected on three points found by its first content-currency audit. The reviewer is now told to run every `git diff` in the merge-base form, so the diff and the commit log describe the same change set once the base branch has moved on. Binary files in the range are recorded in a new `budget.binaryFiles` list instead of forcing a made-up line count, and `review-criteria.json` carries a proper draft-07 `$schema` value. Nothing else in the catalogue changed.

**Upgrade notes:**
- **`diff-review` moved 1.0.0 → 1.1.0, so re-import to pick this up.** The findings document now **requires** `budget.binaryFiles` (an empty array when the range held no binary file); a consumer validating reviewer output against `output-schema.json` must expect the field, and a reviewer prompt built from the old HOWTO template must run `git diff --numstat <base>...<branch>` with three dots.
- **`review-criteria.json`'s `$schema` is now the draft-07 meta-schema URI**, not a pointer to `review-criteria-schema.json`. Editors that used the old relative value for schema association should be pointed at the companion schema directly; the companion still names itself by `$id`.

### Fixed
- **`diff-review` ran `git diff` on a two-dot range (#378).** `git diff A..B` compares two endpoints while `git log A..B` is a commit range, so the skill's paired invocations enumerated different change sets whenever the shared tracker branch had advanced past the fork point, and the budget, `hunk-maps-to-ac` and `scope-declared` criteria judged code the branch never touched. Every `git diff` in `SKILL.md`, `review-criteria.json` and the HOWTO prompt now uses `<base>...<branch>`; `git log` keeps `<base>..<branch>`; the Input Contract says the review covers the branch's commits since the merge base.
- **`diff-review` had no way to record a binary file (#378).** `git diff --numstat` prints `-` `-` for a binary file, and the integer-typed budget could not carry that. `SKILL.md`, `budget.countFirst` and the HOWTO now say a binary row is listed in `budget.binaryFiles` by path and counted as 0 lines; `output-schema.json` adds the required array.
- **`review-criteria.json` used a relative filename as `$schema` (#378).** Draft-07 requires a URI with a scheme naming the meta-schema. The value is now `http://json-schema.org/draft-07/schema#`, `review-criteria-schema.json` rejects a relative value, and `SKILL.md` and the HOWTO state that the criteria file validates against the companion schema.

## [0.23.0] - 2026-10-18

A new `diff-review` injector skill gives a reviewer agent the contract for a lightweight, unanchored read of one commit range against an issue's acceptance criteria and the project charter: a declared read budget, nine criteria with severities, and a single JSON findings document with exactly one verdict that a merge gate can act on without reading prose. `/fw-audit-skills` now audits skill content for currency against the frameworks, tools and practices each skill covers, using two independent analysts with a reconciliation pass, a cheaper `--single-agent` mode, and `--skill` targeting. `electron-development` treats Windows, macOS and Linux as equal development hosts, and its guidance on electron-store, Playwright fuses, the GitHub API and CI actions is current again.

**Upgrade notes:**
- **`diff-review` is new at 1.0.0** and, as `type: injector` with `defaultSkill: true`, is installed into IDPF projects as a default skill on the next hub import. Nothing invokes it yet: its consumer is the merge-back review gate of concurrent `/work --nonstop` (idpf-praxis-dev #3090), still in review there. Non-IDPF projects can wire it by hand per `resources/HOWTO.md`.
- **`electron-development` moved 1.1.1 → 1.3.0, so re-import to pick this up.** `resources/windows-process-kill.md` is renamed `resources/process-cleanup.md`; any rule that loaded it by the old name needs the new one. `relevantTechStack` now lists `windows`, `macos` and `linux`.
- **`/fw-audit-skills` Step 3g reads `.claude/local-metadata/skill-currency-audit.json`.** When the file is absent the audit degrades to the structural checks and says so. A full currency run spawns one or two web-researching analysts per skill; use `--skill` and `--single-agent` to bound the cost.

### Added
- **A new `diff-review` skill (#375).** `review-criteria.json` carries the criteria a per-diff reviewer evaluates — every hunk maps to an acceptance criterion, no files outside the declared scope, tests present and authentic, charter conventions, obvious security faults, `Refs #N` on every commit, the declared spelling policy, no debugging leftovers — plus the count-first read budget, the per-criterion findings policy and the verdict rule; `review-criteria-schema.json` validates it. `output-schema.json` is a self-contained draft-07 schema for the findings document, in the framework findings-schema shape. The implementer's summary is never an input, so the second read stays independent. A clean criterion still emits a pass finding and a partial read caps the verdict at warn, so a consumer can tell "evaluated and clean" from "not evaluated" — the reasoning is in `Construction/Design-Decisions/2026-10-18-diff-review-pass-findings-and-partial-read-warn-cap.md`.
- **`/fw-audit-skills` content-currency audit (#350).** Step 3g dispatches two independent analysts per skill with live research required, collates their findings, and reconciles only the disagreement set with deciding evidence; findings flow into classification, issue bodies and the summary under their own heading with citations. `--skill <name...>` audits a targeted subset and `--single-agent` runs one unreconciled analyst per skill for a first-pass sweep. Prompt, finding schema, severity mapping and the single-agent block are externalized to `.claude/local-metadata/skill-currency-audit.json` with a schema. The first `--single-agent` run on 2026-10-17 audited 54 skills: fail-severity findings became issues #355–#372, and 167 warn-severity findings across 35 skills are recorded in `Construction/Tech-Debt/skill-currency-audit-warnings.md`.

### Changed
- **`electron-development` is cross-platform (#354).** The Windows Platform section became per-OS Platform Notes (file locking and PowerShell `Stop-Process` on Windows, `pkill` and `.app` bundle paths and the quarantine attribute on macOS, `pkill` and executable casing on Linux); the process-kill resource became `process-cleanup.md` covering all three; the E2E launch snippet points at the three-platform `getExecutablePath()`; the `.deb` resource is framed as one host/target pairing; the description, intro and prerequisites no longer assume a Windows host.

### Fixed
- **`electron-development` guidance had drifted from its upstreams (#353).** electron-store is ESM-only and needs Electron 35+; Playwright depends on the `EnableNodeCliInspectArguments` fuse because it bootstraps through the Node inspector; `DEP0190` is the Node 24 `spawn`/`execFile` shell deprecation, not an app-naming symptom; GitHub REST calls carry the `application/vnd.github+json` Accept header and a pinned `X-GitHub-Api-Version`; `net.request` follows release-asset redirects by default; the CI example uses v7 actions on Node 24; ASAR inspection uses `@electron/asar`; the packaged output folder is derived from platform and arch.

### Repository
- **Hub upgraded from v0.107.1 to v0.108.0.** `reviewSweep` is set to `full`, so `/review-issue` sweeps prior art on every unmarked issue.

## [0.22.0] - 2026-10-17

A new `react-native-android-setup` skill checks and sets up the host toolchain a React Native + Android + Maestro project needs: JDK 17, the Android SDK and emulators, Maestro, user environment variables and the OS settings that commonly break builds. It asks before every step, installs under a tool root you choose, and runs administrator changes as a separate phase that survives a reboot. `responsibility-gate` now lists it among the skills that must implement the gate. The rest of this release keeps the repository's own release tooling and dependencies healthy.

**Upgrade notes:**
- **`react-native-android-setup` is new at 1.0.0** and is not installed anywhere until you import it. It is `category: devops`, `type: invokable`, and implements the responsibility gate, so declining at the gate exits with no system changes.
- **`responsibility-gate` moved 1.0.0 → 1.0.1 for its catalogue only.** It gained the new skill in its list of install-capable skills; the gate itself is unchanged.

### Added
- **A new `react-native-android-setup` skill (#343).** Detects what is already present before offering anything, applies each missing item only with per-step consent, and keeps admin-only changes (networking, hypervisor settings) in their own phase that resumes after a reboot. A user-phase item that depends on an admin item still pending is deferred rather than failed, and is applied once its dependency checks present.

### Changed
- **`/prepare-release` sets `package.json`'s version to the release (#347).** `package.json` had read `0.1.0` since the repository was created, so anything detecting the version from it — `/bug` among them — offered a number that never meant anything here. The bump lives in the `pre-commit` extension block so it survives hub upgrades.

### Fixed
- **`npm audit` failed on `brace-expansion` and `braces` DoS advisories (#346).** Cleared by moving to Jest 30, a patched `brace-expansion`, and a `js-yaml` override for the copy Jest still pulls in. Development dependencies only; nothing shipped in a skill changes.
- **`ci-gate-exit-contract` asserted a count of repo-owned `wait-for-ci` sites (#345).** A hub upgrade left two where the test expected three. The test now names the sites it requires, so a hub-side change to the count no longer fails it.
- **A hub upgrade reverted two local fixes (#339).** Hub v0.103.0 untracked the release-notes script that `deploy-dist.yml` runs, and unscoped the `/prepare-beta` CI wait. Both are restored, so release bodies are populated from the changelog again and the beta gate waits on its own branch.

### Repository
- **Hub upgraded from v0.103.0 to v0.107.1**, and the charter refreshed with declared `testing.suites[]` and `px-manager` registered as a companion repository.

## [0.21.1] - 2026-09-13

`tdd-refactor-coverage-audit` 1.6.0 counts flow and contract tests wherever they live. A test file under a path listed in `ignoredSourcePatterns` is now classified like any other, so projects that kept their test directories in that list see their real flow and contract counts. `excludePaths` is the one list that skips a test file, and every file it skips is now named in a new `diagnostics.skippedTestFiles` field, so a zero count always means none were found. Re-import the skill to pick it up.

**Upgrade notes:**
- **The skill version moved 1.5.1 → 1.6.0, so re-import to pick this up.** `/fw-import-skills` replaces imported skills wholesale; a project still on 1.5.1 keeps the old behaviour.
- **Flow and contract counts can rise with no config change.** Any test file under an `ignoredSourcePatterns` entry — your own override or a bundled one such as `**/dist/**` or `**/vendor/**` — is now tallied. Module coverage, `newSources`, `pairedSources` and `missingTests[]` are unchanged.
- **To keep a test tree out of the classes, move it to `excludePaths`.** That is now the documented rule for skipping a test file, and each skip is reported rather than silent.
- **`diagnostics.skippedTestFiles` is additive** — always present, `[]` when nothing was skipped. Consumers reading the existing fields need change nothing.

### Fixed
- **Test files under a source skip list were never classified (#335).** Both skip lists ran ahead of test classification, so flow and contract declarations under an ignored or excluded path were never read and their counts read `0`. `ignoredSourcePatterns` now applies only to sources; `excludePaths` skips a test file and reports it. The trade-offs between this rule and the alternatives considered are recorded in `Construction/Design-Decisions/2026-09-13-exclude-paths-is-the-one-test-skip-rule.md`.

### Changed
- **`tdd-refactor-coverage-audit` 1.5.1 → 1.6.0.** Minor rather than patch because the output gains a field and SKILL.md gains a section, per the versioning policy in `Skills/MAINTENANCE.md`. The fallback procedure documents the same order and field, so the no-Node path stays in parity with the script.

## [0.21.0] - 2026-09-12

A new `electron-error-capture` skill records what happens while you drive an Electron app by hand — page errors, console errors and warnings, renderer crashes and main-process stderr — and writes a timestamped markdown and JSON report with screenshots you can paste straight into a bug. `tdd-refactor-coverage-audit` extends the three-class coverage model from TypeScript and JavaScript to every bundled language, and contract pairing stops being a declaration with no implementation: a contract test can now name the subject it covers in a leading-comment tag instead of depending on its filename. Skill packages are built deterministically from this release on, so regenerating metadata no longer churns checksums for content that did not change. The published skill surface is linted under a consumer-representative ruleset for the first time.

**Upgrade notes:**
- **`tdd-refactor-coverage-audit` moved 1.3.1 → 1.5.1, so re-import to pick any of this up.** `/fw-import-skills` replaces imported skills wholesale; a project still on 1.3.1 sees none of it.
- **`electron-error-capture` is new at 1.0.0** and is not installed anywhere until you import it. It is `category: testing`, `type: invokable`, and needs Playwright available in the target project.
- **Existing audit verdicts are unchanged by the new language coverage.** A `classes` block is additive and a language declaring none still resolves to module-only, so the eleven languages that gained one keep their previous pairing behaviour for module tests.
- **The `**/` glob fix does change which paths some patterns match, deliberately.** `**/` previously compiled without a path-segment boundary, so `**/build/**` matched `electron-cross-build/…` mid-filename. Measured across this repository: 85 patterns contain `**/`, and the fix removes 8 over-matches over 1388 tracked files. A project whose exclusions leaned on the old loose behaviour will see those paths become visible to the audit again.
- **`electron-development` moved 1.1.0 → 1.1.1 for a cross-reference only.** It gained a pointer to `electron-error-capture`; no guidance or snippet changed.

### Added
- **A new `electron-error-capture` skill (#27).** Launches an Electron app headed under Playwright and records every error that arrives while a person drives the app: page errors, console errors and warnings, renderer process crashes, and main-process stderr. On exit it writes a timestamped session directory containing a markdown report, a JSON record and screenshots. It exists because the two things that already worked did not cover this case — errors scroll out of DevTools while you click, and a scripted E2E test cannot explore freely. The report keeps **observed** and **inferred** separate, so it never presents a classification as something it saw. Playwright launch is deliberately excluded from the test suite; the 28 tests cover argument parsing, classification, session naming, summarisation and both renderers, which are the parts that can be asserted without a live app.
- **A `contractAnnotation` grammar and its reader (#329).** `contract` pairing declared `pairing: declared-subject` from #308 onward with nothing implementing the declaration, so the class could only ever pair by its `exempt` globs — the half that needs no reader. A contract test now declares its subject in a leading-comment `@subject` tag, repeatable because one contract commonly covers several subjects, read from the leading comment block only under the same boundary rule as `@covers` and `@flow`. The reader is **injected rather than imported** at the classification site, so the grammar and the classifier can be tested independently; `mergeConfig` carries `contractAnnotation` explicitly, which is what arms it. `contract.declared` remains a total, so existing consumers asserting on it stay satisfied.
- **A `classes` block for eleven more languages (#326).** The three-class model shipped in v0.20.0 reached TypeScript and JavaScript only, so every other bundled language stayed module-only and an end-to-end spec in a Python, Go, Rust, Java, C#, Ruby, PHP, Swift, Kotlin, Dart or Elixir project was still reported as an orphan. Each language gained the classes its ecosystem actually distinguishes, along with support-file ignores that were previously counted as untested sources: `spec/spec_helper.rb`, `spec/rails_helper.rb` and `**/version.rb` for Ruby, `**/package-info.java` and `**/module-info.java` for Java, and the designer, generated, `AssemblyInfo` and `GlobalUsings` files for C#.
- **The published skill surface is linted (#324).** `eslint` now runs over the distributed skill tree under a ruleset chosen to represent what a consuming project is likely to enforce, so a shape that trips a consumer's linter is caught here rather than after import. This is what would have caught #314 in this repository instead of downstream.

### Changed
- **`tdd-refactor-coverage-audit` 1.3.1 → 1.5.1.** One version line covers the language coverage, the contract reader and the glob fix; they were worked as one batch and ship together.
- **A flow location must be a directory reserved for end-to-end tests, never a naming convention inside the shared test tree (#326).** Three bundled languages had encoded the convention instead: Java's `*IT.java`, C#'s `*.IntegrationTests/` and Elixir's `test/**/*_integration_test.exs` are all *also* stem-pairing shapes, so a flow location written that way silently unpaired the module test beside it — Failsafe's suffix took `Payment.java`'s test away from it. All three now name a directory (`e2e/**`, `test/features/**`). The rule is pinned by a test, because it was rediscovered twice after being fixed once.

### Fixed
- **`globToRegex` compiled `**/` with no path-segment boundary (#330).** `**/` became `.*`, so a pattern matched mid-filename: `**/build/**` matched `electron-cross-build/LICENSE.txt` because the compiled expression did not require `build` to start a path segment. It now compiles to `(?:.*/)?`, which matches zero or more complete segments and nothing partial. Affects every consumer of the bundled conventions — `ignoredSourcePatterns`, `excludePaths`, per-language `excludePatterns`, and both `classes.flow.locations` and `classes.contract.exempt`.
- **The `/prepare-release` incomplete-issues pre-check matched nothing (#316).** `gh pmu list` declares `-s, --status string` — a single value, not a repeatable list — so `--status backlog,in_progress,in_review` was passed as one status named `backlog,in_progress,in_review`, which no issue carries. The command still exited 0 and printed `No issues found` whatever was open on the branch, so a release over unfinished work looked exactly like a release over a clear one. The correction reads the unfiltered `gh pmu list --branch current`, whose `STATUS` column is what a releaser wants anyway. **The correction lives in a `USER-EXTENSION` block**, because the command spec is a hub-regenerated copy and anything outside a block is overwritten; the durable fix is filed upstream as `rubrical-worker/idpf-praxis-dev#2898`.
- **Skill packages were not built deterministically (#317).** Zip archives embedded file timestamps, so rebuilding byte-identical content produced a different archive and therefore a different registry checksum — four hand reconciliations across v0.19.0 and v0.20.0 were correcting exactly that. Archive timestamps are now zeroed, so a rebuild of unchanged content is a git no-op. Verified on this release: all 54 packages rebuilt with zero diff.
- **Registry `generatedAt` churned on every regeneration (#327).** Even with deterministic archives the registry rewrote a fresh timestamp each run, so the regeneration step could never be a clean no-op and the drift it was meant to detect stayed hidden in the noise. `generatedAt` is now frozen against the tree's content.
- **The release metadata check compared two constants (#319).** It asserted `skill-registry.json`'s `version` against `package.json`'s. Both have read `0.1.0` since before v0.19.0 and neither tracks the release tag, so it printed `Match: true` whatever had happened to the registry — a vacuous gate sitting beside a real one. It now verifies that the registry describes the skills actually on disk and that every recorded checksum matches the archive it names, which is only a stable assertion because #317 made the archive bytes deterministic.
- **`coverage/` was not gitignored (#318).** The release coverage gate left roughly 1.3MB untracked on every run, which made `git status` unreadable at exactly the moment a releaser needs to trust it. Added in a project-owned block, deliberately outside the hub-managed sections.
- **Every `/skill-validate` step is runnable again (#331).** Step 3.3 invoked `build-skill-catalog.js`, deleted by `a511aef`, and Step 4.1's grep was imprecise enough to pass on files it had not really checked. The command also read skill metadata through the hub symlink rather than from this repository. All three are corrected inside `USER-EXTENSION` blocks and held by a spec test, with the durable fix owed upstream.

### Repository
- **The gate-path assertion narrowing is recorded as a design decision (#320).** `51fa6bf` narrowed `ci-gate-exit-contract.test.js` to assert path existence only where absence would be this repository's fault. The reasoning — that the original assertion read an environment property as a repository one — lived only in a commit message, which is not where the next person looks.
- **The extension-block correction pattern is recorded (#316).** Three parts: place the correction inside a `USER-EXTENSION` block, name the superseded form explicitly so a correct listing does not sit silently beside a misleading one, and scope any guard test to the block's own content so it survives hub regeneration.

## [0.20.1] - 2026-09-12

`tdd-refactor-coverage-audit` 1.3.1 removes the regex shape in its flow-annotation reader that failed `eslint-plugin-security`'s `security/detect-unsafe-regex`, so a project running that rule as an error can lint a tree containing the imported skill again. Parsing behaviour is unchanged in every case: a recognised tag carrying a value still reads as declared, a recognised tag with no value still reports as malformed, and an unrecognised `@tag` is still prose the reader ignores. Re-import the skill to pick it up — nothing else in the catalogue changes.

**Upgrade notes:**
- **The skill version moved 1.3.0 → 1.3.1, so re-import to pick this up.** A project still on 1.3.0 keeps the flagged shape; `/fw-import-skills` replaces imported skills wholesale, so a local patch there is erased at the next import.
- **No output or configuration change.** Pairing verdicts, the `classes` object, the legacy top-level fields and every language entry are identical to 1.3.0. Consumers need change nothing.

### Fixed
- **The flow-annotation tag regex tripped a star-height check (#314).** `parseFlowAnnotations` matched the tag and its optional whitespace-separated value in one end-anchored expression, which placed quantifiers inside a `?`-quantified group — star height 2, which is what `safe-regex` flags and therefore what `security/detect-unsafe-regex` reports. The tag match and the value extraction are now separate: the tag is matched on its own and the remainder taken by offset and trimmed, so no quantifier sits inside a quantified group and **any** star-height checker is satisfied, not one rule in one linter. Suppressing the rule with a disable comment was rejected for that reason — a comment silences one scanner, must itself survive into `.min-mirror/` and the packaged zip to reach a consumer at all, and leaves the shape in place. **The rule's verdict was structural, not a real hazard:** the expression was measured across four adversarial shapes at 20,000–40,000 characters and scales linearly, worst case 0.35 ms. **The new tag match is deliberately not `^`-anchored** — the original searched anywhere in the pre-trimmed line, and anchoring would silently stop recognising a tag preceded by prose, a behaviour change no test pins. Verified by a differential run over 14 inputs with no differences. Recorded in `Construction/Design-Decisions/2026-09-12-measure-the-regex-before-trusting-the-scanner.md`.

### Repository
- **The mirror's copy of the audit script was synced explicitly.** `scripts/test-coverage-audit.js` is a copy-as-is file, so no prose regeneration reaches it and the mirror is what the distribution ships — an unsynced copy would have published 1.3.1 still carrying the old shape, the failure v0.20.0 hit one release earlier with a stale mirror.
- **The guard pins the regressed shape rather than deriving it.** It asserts the old literal's absence and the new form's presence in the source, using `String.raw` on both needles: written through a quoted heredoc the first version's `\s` reached the file as an escape, so the needle became a string appearing nowhere — a vacuous pass in a test whose only purpose is to detect a literal. It will not catch a different star-height shape introduced elsewhere, which is accepted: this repository has no eslint, no `eslint-plugin-security` and no `lint` script, so the rule's own verdict cannot be asserted here at all.

## [0.20.0] - 2026-09-12

`tdd-refactor-coverage-audit` goes from one notion of a test to three. A language entry can declare `module`, `flow` and `contract` classes, each pairing by its own rule and reported against its own denominator — so an end-to-end spec named for the journey it walks is no longer counted as an orphan beside the source it exercises. Flow specs say what they cover in a leading-comment `@covers` / `@flow` tag instead of by filename, which lets an existing end-to-end suite pair without renaming a single file. GDScript joins the bundled languages with both mainstream harnesses recognised, and a new top-level `excludePaths` list silences fixture and generated trees without disabling pairing for the whole language.

**Upgrade notes:**
- **The skill version moved 1.2.0 → 1.3.0, so re-import to pick any of this up.** Everything below ships inside that one skill; a project still on 1.2.0 sees none of it.
- **Existing verdicts do not change.** A language entry that declares no `classes` block resolves to module-only behaviour, `excludePaths` is optional, and the legacy top-level `newSources` / `pairedSources` / `coverage` / `missingTests[]` fields carry the module class exactly as before. Adding the new language entries widens reach without altering any existing pairing.
- **`classes.module.coverage` is absent, not zero, when a language has no module sources.** A consumer reading it unconditionally will see `undefined` rather than a misleading `0%`.

### Added
- **Per-language test classes (#308).** A language entry may declare `classes`, naming the kinds of test it recognises and how each pairs: `module` by filename stem (today's behaviour), `flow` by leading-comment annotation, `contract` by declared subject or an `exempt` glob. Stem matching is correct for unit tests and wrong for everything else — an end-to-end spec is named for the journey it walks, so no source shares its stem, and it was reported as an orphan while the source it exercises was reported as untested. Both halves of one mistake, from one cause. The block is **optional and its absence is not a gap**: a language declaring no `classes` resolves to module-only, so no existing entry changes verdict, and the bundled `python`, `go`, `rust` and `java` entries declare none. `pairing` is constrained by a JSON Schema `pattern` rather than an `enum` deliberately — the bundled validator in `test-coverage-audit.js` implements `pattern` and not `enum`, so an `enum` would be decorative and admit any string. Recorded in `Construction/Design-Decisions/2026-09-11-pattern-not-enum-in-bundled-conventions-schema.md`.
- **A top-level `flowAnnotation` grammar (#308).** Defines the tags a flow spec uses to declare what it covers: `@covers` (an issue or acceptance-criterion reference, repeatable, because a flow commonly covers several) and `@flow` (a stable journey name, not repeatable). Top-level rather than per-language because the tags are identical everywhere and only the comment syntax around them differs. **Tags are read from the leading comment block only**, and that boundary is part of the grammar rather than an implementation detail — a `@covers` string appearing later in a file is prose, a fixture or a comment inside a test case, and reading further would let it silently pair a spec. Declaring the boundary is what makes the rule checkable by whichever reader runs.
- **The flow annotation reader (#311).** Reads the tags out of each spec sitting in a `classes.flow` location and pairs the spec to what they name. The leading block runs from the top of the file to the first line that is neither blank nor a comment, to the close of a `/* */` comment, or to a blank line once the block has started. **Every `@covers` is recorded**, not just the first. A spec with no recognised tag lands in `classes.flow.undeclaredSpecs` with a hint naming the tags to add; a recognised tag carrying no value lands in `diagnostics.malformedAnnotations` and is **reported, never thrown**, so well-formed tags beside it still read — following the existing exit contract, where a non-zero exit is reserved for schema and usage errors and never for findings. An unrecognised `@tag` is not malformed at all, just prose the reader ignores. **An undeclared flow spec is deliberately not a module orphan**: an orphan means "this source has no test", an undeclared spec means "this test does not say what it covers" — different problems, different fixes, reported separately. Pairing here is filename-independent, so renaming an annotated spec to match a source stem changes nothing; that is the property the flow class exists to provide.
- **A top-level `excludePaths` glob list (#309).** Names paths that are **not expected to have tests** — golden files, fixture trees, generated sources, scratch directories. A matching source is skipped before language detection, so it is neither counted nor reported as unpaired. **Per-language pairing is untouched, and that is the difference that matters**: silencing an assurance-ladder tree previously meant disabling pairing for the whole language, which hides genuine gaps in order to suppress known non-gaps. A non-matching source in the same language still pairs and still reports as unpaired when it has no test. Three keys now say three different things, documented side by side: `excludePaths` (this path is not expected to be tested, whatever language claims it), per-language `excludePatterns` (this file is not a source *of that language*), and `ignoredSourcePatterns` (this file is structurally untestable anywhere). A project's own list is **concatenated** with the bundled one, so declaring one never silently drops the shipped entries.
- **A `gdscript` language entry recognising both mainstream harnesses (#309).** GUT uses `test_{stem}.gd` and gdUnit4 uses `{stem}Test.gd`, and the two namings are incompatible. Both are listed, because the entry cannot know which a project uses and recognising only one would report every source in the other kind of project as untested — the same all-or-nothing failure `undetermined` exists to avoid. Colocated and mirror forms are both legal in Godot projects, and the mirror patterns carry `**` from the first commit rather than acquiring it in a later repair, following the `dart` precedent set in #298.

### Changed
- **`tdd-refactor-coverage-audit` 1.2.0 → 1.3.0.** One version covers every engine and convention change in this release; they were worked as one batch and ship together.
- **The audit reports module, flow and contract with separate denominators (#310).** Output gains a `classes` object — `module` with `sources`/`paired`/`unpaired`, `flow` with `declared`/`undeclared`, `contract` with `declared` — each computed over its own population rather than one blended ratio. **`classes.module.coverage` appears only when `module.sources` is above zero**: a language with no module sources has nothing to divide, so no division is performed rather than reporting a misleading `0%`. Test files are classified **before** source detection, because a language's `excludePatterns` reject its own test shapes, and a spec in a `classes.flow` location is treated as a flow spec that pairs nothing by stem. **The legacy top-level fields carry the module class and are unchanged**, which is what makes this a minor release rather than a migration — a consumer reading only `newSources`, `pairedSources`, `coverage` and `missingTests[]` sees exactly what it saw before.
- **The `csharp` entry reaches Godot Mono layouts (#309).** Checked against the gdUnit4 repositories themselves rather than a published rule, since gdUnit4 documents no C# naming convention and defers to standard .NET practice: `ExampleProject.Test/test/CalculatorTest.cs` and `Api.Test/src/asserts/BoolAssertTest.cs` (singular, separate test project) alongside `Examples/.../CSharpArrayTests.cs` (plural). The plural `{stem}Tests.cs` and `{stem}.Tests.cs` forms were already covered; the **singular `{stem}Test.cs`**, predominant in gdUnit4Net, matched nothing and is now added in both the colocated and `**/` forms. The separate-test-project *location* needed no change — the location-blind `**/` patterns already reach a sibling `<Project>.Test/` directory, which `{dir}`-anchored patterns never could.

### Fixed
- **`deploy-dist.yml` referenced three scripts absent from a runner checkout (#312).** `update-release-notes.js` and its require closure — `lib/input-validation.js` and `lib/exec.js` — existed locally only through the `.claude/scripts/shared` symlink into the framework hub, so the deploy job was exposed to a runtime failure on the step that invokes them. **The cause was a `.gitignore` rule this repository owns, not the hub upgrade that exposed it**: a blanket `.claude/scripts/shared` entry sat seventy lines below a carefully written by-contents block, and git will not re-include a file whose parent directory is excluded, so the force-track negations above it had never taken effect. This was the third occurrence of one loop — #210 force-tracked the file, a hub upgrade deleted it, #303 force-tracked it again, the v0.102.0 upgrade deleted it again — because each previous fix used `git add -f`, which works once and leaves the cause in place. The blanket rule is removed, `lib/exec.js` gains the negation it never had (the closure is three files, not two), and a comment in both `.gitignore` and `README.md` records that such a rule must never be reinstated. Two properties kept it hidden for three rounds: the symlink makes tracked and untracked indistinguishable in ordinary use, and the blanket rule kept the deletions out of `git status`. Recorded in `Construction/Design-Decisions/2026-09-12-fix-the-blanket-ignore-rule-not-the-fourth-retrack.md`.
- **`prepare-beta.md` Step 4.3 invoked the CI gate unscoped (#312).** Bare, `wait-for-ci.js` passes a null filter and `selectRun()` returns the newest run repo-wide, so a green run on an unrelated branch could supply the verdict for a beta tag — the #2464 contract. Step 3 of the same command, thirty-nine lines above, already scoped it correctly, so one command carried both forms of the same call. The tracked copy is now scoped to match. It is hub-managed and reverts on the next regeneration, so the durable fix is filed upstream as `rubrical-worker/idpf-praxis-dev#2889`.

### Repository
- **`tests/workflows/` now runs in CI (#312).** `skill-ci.yml` ran `npx jest tests/skills/` only, so the three suites that guard this pipeline had never executed on a runner. That is why `581594e` — the commit that deleted the three scripts above — is recorded green: `deploy-dist-tracked-paths.test.js` lives in `tests/workflows/` and was never loaded, and the defect was caught instead by a local `/work` verification sweep. A guard that only runs locally is not a guard. 163 suites before, 166 after.
- **The gate-path existence assertion was narrowed to paths this repository owns (#312).** Widening CI surfaced `ci-gate-exit-contract.test.js` asserting `fs.existsSync` on every invoked `wait-for-ci.js` path — which passes on a developer machine only because the hub symlink resolves it, and cannot pass in a checkout where that script is not force-tracked. It was reading an environment property as a repository one. A path is now asserted when its absence would be this repository's fault: tracked in git, or hub-provided and the hub tree present, detected by `lstat` for a symlink rather than by directory existence, since the directory exists in both environments. **Narrowed, not relaxed** — no workflow invokes `wait-for-ci.js`; it runs from command specs on a developer machine, which is where the hub provides it, and that is the distinction from `deploy-dist-tracked-paths.test.js`, which asserts tracking for scripts a *workflow* invokes and is left untouched. A guard test holds the narrowing against becoming a silent no-op.
- **The minimized mirror for `tdd-refactor-coverage-audit` was stale and shipping.** Its `SKILL.md` was committed at the #298 state and carried none of this release's documentation, while three sibling files had been regenerated but never committed. `deploy-dist.yml` ships the browsable skill directories from `.min-mirror/`, so the distribution would have published pre-#308 content under a current version. The mirror is regenerated at 79% of source against an 86% threshold.
- **The skill version and its six recording surfaces were reconciled.** 1.2.0 was already published without any of this release's features, so the source and mirror frontmatter, the packaged zip, `skill-registry.json`, `SKILLS-manifest.json` and the `MAINTENANCE.md` row were all moved to 1.3.0 together — a partial bump is worse than none, because it makes the artifacts disagree about what they are.
- **A registry/zip checksum divergence was reconciled twice.** Registry checksums are computed over packaged zip bytes and zips embed timestamps, so any rebuild changes the checksum for byte-identical content; a stray rebuild between commits leaves the registry asserting a checksum for a zip not in the tree. v0.19.0 recorded the same thing. Deterministic packaging — zeroed archive timestamps — is the fix worth having rather than a fourth manual reconciliation.

## [0.19.0] - 2026-09-10

### Changed
- **`electron-cross-build` and `electron-development` reclassified `injector` → `reference` (#277, #278).** Both skills' `resources/` hold only Markdown guides, and no framework command or shared script reads anything from them at runtime — so neither was ever an injector. `/fw-audit-skills` surfaced this as a `defaultSkill` regression against #256/#257, which it is not: **#264** deliberately set `defaultSkill: false` for both a day later, because `category: platform` skills must not auto-install into every project, and added `tests/metadata/skill-registry-default-platform.test.js` to hold that. The real conflict was between `typeRules.injector`, which requires `defaultSkill: true`, and #264, which requires it stay `false`. Both cannot hold for a platform-category injector, and the field that was wrong is `type`. Resolved by reclassifying rather than relaxing `typeRules` or reverting a recorded decision — see `Construction/Design-Decisions/2026-09-10-platform-skills-reclassified-not-defaultskill-relaxed.md`. `user-invocable: false` is removed rather than set to `true`, matching all 17 existing reference skills, which omit the key. **This is substantive, not frontmatter-only:** minimization is type-aware, so both skills' `SKILL.md` and every resource guide moved from copied-verbatim to AI-minimized, changing `.min-mirror/` content and both packaged zips. `validate-minimization.js` now validates them instead of skipping them as type-exempt.
- **`tdd-refactor-coverage-audit` 1.1.0 → 1.2.0.** One version covers all seven engine and convention changes below; they ship together and were worked as one batch.
- **Go now pairs by package, via a declared `pairingScope` (#293).** Go requires only the `_test.go` suffix, not one test file per source file, and the dominant idiom is one test file per package — so in a package where `handlers_test.go` exercises `handlers.go`, `routes.go` and `middleware.go`, two of the three were reported untested however thoroughly covered. Per-file pairing encoded a JavaScript/Java assumption into a language whose community does not follow it. No pattern can express the fix: `expandTestPatterns` substitutes `{stem}` from the source, so "any `_test.go` in this directory" is not sayable as a glob, and a literal `*` in the stem position would abuse the placeholder rather than declare intent. Adds `pairingScope` to the language definition — `file` by default and when the key is absent, `directory` opt-in — following the precedent `rust` set with `inlineTests`. Declared in the schema rather than admitted silently by `additionalProperties: true`. Coarser by design: one test file marks every source in its package paired. The trade is deliberate — the audit is advisory, the previous behaviour was a false negative on *every* non-eponymous source in an idiomatic Go project, and the imprecision is bounded by the package, which is the unit `go test -cover` itself reports in. Under `directory` scope the reported `expected`/`checked` list is the directory's test-shape globs, not a per-file candidate, so the output no longer appears to demand one test per source. **No other language adopts it**, recorded with the reason: the trade is justified only where the toolchain *enforces* colocated tests and the idiom is package-level test files, and Go alone meets both.

### Added
- **`vue` language entry (#300).** `.vue` matched no `sourceExtensions`, so single-file components were skipped before being counted — not paired, not missing, not undetermined, and absent from `newSources`. A Vue project's coverage was computed over whatever `.ts` utilities it happened to contain, with every component invisible and nothing saying so. The conventions file is keyed by **extension, not framework**: React, Angular, Solid and Preact are `.ts`/`.tsx`/`.js`/`.jsx` and were already covered, so `.vue` sat in `svelte`'s position — an extension nothing else claims — and was missing for no reason beyond not having been added. Twelve patterns covering colocated, sibling `__tests__/`, and both mirror conventions (Vue CLI `tests/`, Nuxt `test/`). Vue tests are `.ts`/`.js` and never `.vue`, so the entry maps a `.vue` source to a TypeScript or JavaScript test, exactly as `svelte` does. `App.vue` is deliberately **not** excluded: `**/index.ts` is excluded because a barrel file is pure re-export with nothing to test, whereas `App.vue` regularly carries layout, `router-view` and global providers.
- **`dart` language entry (#298).** Every `.dart` file was skipped by `detectLanguage`, so a Dart or Flutter project was not audited at all. Dart is the cheapest well-specified addition available: `flutter test` and `dart test` *require* test files to end in `_test.dart` and live under `test/`, and the community mirrors the `lib/` tree exactly, so there is one layout to encode and pairing is unambiguous. Both halves ship together deliberately — the convention *is* a mirror tree, so a `{dir}`-anchored set would pair nothing, and `build_runner` emits generated files directly into `lib/` beside hand-written ones where they routinely outnumber them. An entry without exclusions would report a coverage figure dominated by machine-written code: a worse first impression than the current silence. Excludes `*.g.dart`, `*.freezed.dart`, `*.mocks.dart`, `*.gr.dart`, `*.config.dart`, `generated_plugin_registrant.dart` and `.dart_tool/`.
- **Generated Go sources are excluded from the audit (#294).** `*.pb.go`, `*_grpc.pb.go`, `zz_generated*.go`, `mock_*.go`, `*_mock.go`, `*_string.go` and `doc.go` were all counted as untested human-written sources. In a service with protobuf definitions and generated mocks these routinely outnumber hand-written files, so the untested count was dominated by files that will never have tests, drowning the genuine gaps the audit exists to surface. **The placement decision is the substantive part**, and it needed no new mechanism: a per-language exclusion list already exists as `excludePatterns`, already in the schema, already used by `go` for `_test.go` and `vendor`, and applied *in addition to* the global `ignoredSourcePatterns` rather than instead of it. `test-coverage-audit.js` already treats the two as equivalent, so neither pollutes `diagnostics.unrecognizedExtensions` — routing a `.go` exclusion there would report the audit as having no Go entry at all. **A later language's generated-code globs belong on that language's entry** (`*_pb2.py` on `python`, `*.g.cs` on `csharp`), recorded so the next person has a known home. `cmd/**/main.go` is deliberately **not** excluded: it regularly carries wiring worth testing, and no convention guarantees it is inert.
- **Java reaches a multi-module test tree (#292).** The mirror pattern was anchored at the repository root, so a Maven or Gradle build where each module carries its own `src/main/java` and `src/test/java` paired nothing. Worse than #291's case, because the `undetermined` safety net does not fire: `testShapeGlobs` opens `{dir}/{stem}Test.java` to `**/*Test.java`, which *does* match the module test, so the convention is judged present and every unpaired source routes to **missing** — a confident zero on a project the tool cannot read. Adds `**/src/test/java/**/` variants, retaining every existing pattern. `{stem}IT.java` (Maven Failsafe) and `{stem}TestCase.java` (JUnit 3) are now recognised, both previously unreachable in any layout. A `kotlin` entry is **deferred to #299**, recorded with the reason: Kotlin is an extension-coverage question, not a pattern-anchoring one.
- **Python reaches a nested test tree (#296).** This entry was #291's cited exemplar of correct behaviour, and that citation was only half right — its `tests/` patterns reach a **flat** `tests/` directory, which `typescript` and `javascript` could not, but none carried `**` in the directory portion. The `src/` layout the Python Packaging Authority recommends pushes projects straight into a nested `tests/` tree that paired nothing. Adds `tests/**/` and `test/**/` variants for both naming conventions; the fourth also closes an asymmetry where `tests/` supported both `test_{stem}` and `{stem}_test` while `test/` supported only the first.
- **Ruby gains a colocated minitest pattern and a Rails migration exclusion (#297).** The spec side carried colocated, flat and mirror forms; the test side only flat and mirror, so a project keeping minitest files beside their sources paired nothing while the equivalent RSpec project paired. Separately, the global list carries `**/migrations/**` but Rails uses `db/migrate` — singular, different word — so every migration in every Rails project sat permanently in the untested denominator. Engine and multi-gem `spec/` layouts are deliberately **not** supported, recorded rather than left to be rediscovered.
- **A test asserting typeRule field *values* across all skills (#280).** Type-rule conformance was enforced only by `/fw-audit-skills`, run on demand and verified by hand, and that gap had already cost the project once: #256 and #257 each carried the AC "Add `defaultSkill: true`", both were checked off after confirming the field was **present**, and it had been added as `false`. A presence check and a value check are one character apart to write and were three months apart to discover. The test reads `typeRules` and `validValues` from `skill-requirements.json` at test time rather than restating them, and derives the skill list by listing `Skills/` — a hard-coded list would reintroduce the same class of gap, since a new skill would simply go unchecked. Distinguishes a missing field from one present with the wrong value, and names skill, field, expected and actual. Verified against the real pre-fix files rather than a fixture: the checker run over both electron `SKILL.md` files at their pre-reclassification commits reports exactly two violations, both wrong-value on `defaultSkill`.

### Fixed
- **YAML frontmatter delimiters were stripped from a minimized `SKILL.md` (#278).** A minimization pass removed standalone `---` lines as horizontal rules, which also removed the frontmatter's own opening and closing delimiters — so the block parsed as body text, and the damage reached the packaged zip. Worth recording because it passed **every existing gate**: `validate-minimization.js` compares sizes only, packaging does not parse mirror frontmatter, and `skills-manifest.test.js` reads `Skills/` source rather than the mirror. It was caught by the value-level assertion added for #277/#278 attempting to parse the zip's frontmatter and getting an empty document.
- **Directory listings are now cached for the life of one audit run (#296).** Adding the first glob-bearing patterns to `python` meant each unpaired source triggered full tree walks, taking #285's cache guard from under 78 `readdirSync` calls to 123. Caching match results does not help — candidates are expanded per source (`tests/**/test_mod0.py`, `tests/**/test_mod1.py`), so the strings differ; what repeats is the `readdirSync` of the same directories, once per candidate per source. One directory cache per run fixes it and is strictly cheaper than the previous behaviour, since the tree does not change during a run.

### Repository
- **Registry checksums are computed over packaged zip bytes**, and zips embed timestamps, so a rebuild changes the checksum for byte-identical content. A transient rebuild of `api-versioning.zip` during this release's work left the committed registry asserting a checksum for a zip that had since been restored. Regenerated and verified against the committed artifact — for a distribution repository the checksum is a consumer-facing verification artifact, so a stale value is a correctness problem rather than noise.
- **`README-DIST.md` skill-type tables corrected.** Injector Skills 5 → 3 and Reference Skills 17 → 19, with both electron skills moved between the tables to match their new `type`.

## [0.18.0] - 2026-09-09

### Changed
- **`tdd-refactor-coverage-audit` 1.0.1 → 1.1.0.** One version covers all four engine changes below; they ship together and are only meaningful together.
- **Stock `typescript`, `javascript` and `svelte` conventions now pair a mirror test tree (#291).** Every `testPattern` for those three was `{dir}`-anchored, so a project keeping tests in a repository-rooted mirror (`tests/unit/services/foo.test.ts` for `src/main/services/foo.ts`) paired **nothing** and the audit reported zero coverage for the whole project. The mirror layout is conventional in both ecosystems, and `python`, `ruby`, `elixir` and `java` already carried non-`{dir}` patterns — these three were the outliers. Adds `tests/**`, `test/**` and `__tests__/**` rooted patterns to all three entries, retaining every existing pattern so colocated pairing is unaffected. The matcher already supported `**` in the directory portion, so no engine change was required. Measured against this repository: 51 tracked JavaScript sources paired **0** under the `{dir}`-anchored set and **29** with the mirror patterns added.
- **`undetermined` is now decided by test *location*, not test *shape* (#295).** The safety net added in #285 asked only whether a project contained a file shaped like its language's tests. Shape and location are independent axes and it measured the first: `testShapeGlobs` opens `{dir}` to `**`, so nine of the ten bundled languages produce a location-blind glob such as `**/*.test.js`, which matches the project's own correctly-named tests wherever they sit. A mirror-layout project therefore *satisfied* the check and every source was reported as missing a test. The two populations received each other's verdicts — a project with 173 tests reported `coverage: 0.0` while a project with **no tests at all** reported `1.0`, and #285's documented behaviour was delivered exclusively to projects it was not written for. Only `elixir`, whose patterns carry no `{dir}`, was unaffected. Classification now requires that tests of the language exist **and** that no source of that language paired anywhere in the project. This needs project-wide pairing counts, which are not known inside the per-file loop, so unpaired sources are deferred into a pending bucket and partitioned after iteration — a re-partition of an array already in memory, not a second filesystem walk. Known imprecision, recorded rather than left to be discovered: a monorepo pairing in one package and not another still reports `missingTests` for the unreachable package.

### Added
- **`diagnostics.unrecognizedExtensions` in the result envelope (#299).** A source file whose extension matched no language entry left the loop before it was counted, and no envelope field made the skip visible — a Vue project with 80 untested components and 2 tested utilities reported `coverage: 1.0`, and a change touching only `.vue` files reported `newSources: 0`, indistinguishable from a change that touched nothing. Reported as a **count keyed by extension** rather than a file list: the audit runs over changed files, and a real change set is mostly `.md`, `.json`, `.lock` and `.png`, which a per-file list would bury. The grouped form stays readable at any change-set size and is self-prioritising — an entry reading `".vue": 82` says what to add next, so the language backlog populates from evidence. Files with no extension count under an explicit `"(none)"` key. A `diagnostics` **container** rather than a top-level field, so #301 could add its own entry kind instead of a second field meaning "something the audit ignored". Two skips deliberately stay out: `ignoredSourcePatterns` matches and `excludePatterns` rejections are recorded decisions, not gaps. A suppression list for known-non-source extensions was considered and rejected — it goes stale and can only hide a row someone wanted.
- **`diagnostics.unreachableLanguageEntries` in the result envelope (#301).** Reports each language entry no file can reach, as `{ name, shadowedBy }`, because every one of its extensions is already claimed by an entry ahead of it. Reuses the `diagnostics` container #299 introduced. Partial shadowing is deliberately not reported — an entry keeping even one unclaimed extension can still match.

### Fixed
- **An `additionalLanguages` override was unreachable whenever a bundled entry claimed the same extension (#301).** `mergeConfig` appended override keys *after* the bundled map and `detectLanguage` returns on the first extension match, so a project entry declaring `.js` sat nine positions behind bundled `javascript` and was never consulted. It validated, merged, and had **no observable effect of any kind** — dead config that looked live. The only expressible workaround was overriding the `javascript` key itself, which replaces the bundled definition wholesale and requires restating every bundled pattern by hand: the staleness trap #291 argues against, and for a claimed extension it was the *only* route. Override-declared entries are now consulted before bundled ones, with same-key wholesale replacement unchanged. Entries that remain unreachable are reported rather than passing silently, stated as a property of **position, not origin**, so two override entries colliding with each other are caught by the same check. **Upgrade note:** a project already carrying a colliding override has been running with it inert; this release makes it live, so `coverage` can move in either direction on the first run after upgrade. Called out explicitly rather than shipped as a silent bug fix, because the discontinuity is otherwise unattributable — `--config-only` shows the resolved language order.
- **A worked `testCoverageAudit` example for dot-directory layouts (#289).** `SKILL.md` carried exactly one Project Override example — a `myDsl` block with `spec/{stem}.spec.mydsl` — which demonstrates the three merge keys but not the awkward case a field report actually hit: a source root that is a dot-directory with a test root that does not mirror the source path. Adds that example, states that a pattern omitting `{dir}` is anchored at the repository root, and states that `{stem}` and `{dir}` substitute inside override `testPatterns` exactly as in the bundled conventions — documented until now only for the bundled set. `_meta.description` in the conventions file named the config key and stopped there; it now points at the section where the mechanism is explained. The example only works because of #301; before 1.1.0 the entry validated, merged and was never reached. The docs also state plainly that this particular layout no longer *requires* an override, since #291 gave bundled `javascript` a `tests/**` pattern that reaches it — the example shows the mechanism, not a necessity.

### Repository
- **Charter refreshed against the codebase.** `generateFromCharter()` had been failing outright on the charter title, so `domain-entities.json` had never been generated; it now exists and validates. Tech Stack recorded as Node.js with Jest 29 rather than "to be determined", Test-Strategy records the 173 test files and the `verificationCommands` gap, and Architecture and Milestones record that the distribution repository exists and that `SKILLS-manifest.json` — not a `skill-catalog.json` — is the Praxis Hub Manager registry.
- **Release-gate recipes installed** into `prepare-release`, `prepare-beta` and `merge-branch`: `nodejs-tests`, `dependency-audit`, `coverage-gate` and `ci-gate-before-merge`. The coverage gate is calibrated to this suite's measured baseline (statements 60, branches 57, functions 68, lines 60 against actuals of 62.17/59.77/70.85/62.47) rather than the recipe's default 80%, so a failure means a real drop instead of standing debt.
- **`prepare-beta.md` Step 4.3 invoked `wait-for-ci.js` bare.** Unscoped, the gate passes a null filter and `selectRun()` returns the newest run repo-wide, so an unrelated branch could supply the verdict (#2464). Now scoped with `--branch`, matching `merge-branch` and `prepare-release`.
- **`json-validator`, `mutation-testing` and `property-based-testing` enabled for this project** via Praxis Hub Manager.

## [0.17.0] - 2026-09-01

### Changed
- **`tdd-refactor-coverage-audit` gained an `undetermined` verdict, and `coverage` changed meaning (#285).** The audit had two outcomes per source — paired or missing — so a project layout its `testPatterns` could not express was reported identically to a source whose test was never written: a depressed coverage figure and a list of expected paths that were never going to exist. The reader had no signal that the tool had not understood the layout, so the natural response was to doubt the project rather than the audit. A source is now **undetermined** when its language was detected, no candidate exists on disk, and the project contains no file anywhere matching that language's test-shape globs. Output gains `undetermined[]` (`{ file, language, checked }`) and `undeterminedCount`. **`coverage` is now `pairedSources / (pairedSources + missingTests.length)`** — undetermined sources leave the denominator, so the ratio describes only files the audit understood. This is a **breaking change in meaning** for any caller comparing `coverage` to a floor: an unreadable layout now reports `1.0` beside a non-empty `undetermined[]`. Recorded in `Construction/Design-Decisions/2026-09-01-coverage-undetermined-verdict.md`.
- **CI now runs on every branch (#287).** `skill-ci.yml` restricted its push trigger to `branches: [ main, 'isd/**' ]`, so every other branch got no CI at all — silently, with no run and no error. The gap reached the release path: `/prepare-release` creates `release/$VERSION` itself, and `release/**` was not listed either, so the release command produced a branch its own pre-merge CI gate could never see a run for. The filter is removed rather than extended: `/create-branch` takes an arbitrary name, so no enumerated list stays correct. `pull_request` keeps its `main` filter. Recorded in `Construction/Design-Decisions/2026-09-01-ci-branch-coverage-no-allowlist.md`.

### Fixed
- **`tdd-refactor-coverage-audit`'s self-exclusion guard was dead for every compound-suffix test file (#284).** The guard compared a file against a candidate built by `expandTestPatterns`, which substitutes the file's own stem — and `path.basename('foo.test.js', '.js')` is `foo.test`, so the candidate was `foo.test.test.js`, never equal to the file being tested. Test files were therefore counted as unpaired sources, depressing `coverage` and emitting impossible expected paths. Replaced with a glob predicate matching `{stem}` left open. The fix is confined to the guard: `expandTestPatterns` is shared with the pairing path, so changing its stem derivation would also alter the expected test path of every dotted source filename in every language. Adds the suite's first `audit()`-level tests, over a temp git repo covering all ten bundled languages.
- **The conventions schema required a `languages` field that `mergeConfig` discards (#286).** Every `framework-config.json` → `testCoverageAudit` override had to carry a field the consumer never reads; omitting it failed validation, and the documented example in `SKILL.md` was itself rejected by the shipped schema. The schema now exposes two entry points over shared `$defs`: a strict root that still requires `languages` for the bundled conventions file, and a lenient `#/$defs/override` that requires nothing. Composed with `allOf` rather than a `$ref` carrying a sibling `required`, because the bundled validator early-returns on `$ref` and would have dropped the sibling silently. A test now asserts schema and consumer agree in both directions — the assertion whose absence allowed the defect.
- **`wait-for-ci.js` exit 3 is now documented identically at every repo-owned gate (#287).** It returns `3` with `success: false` and `status: "no_runs"` when no CI run exists — not a pass. `/prepare-release` enumerated no exit codes at all under a heading reading *"CRITICAL: Do not proceed until CI passes"*, while `/work` Step 1a enumerated `3` as *continue*. Each site now states the same meaning and its own action. Two adjacent defects fixed alongside: `merge-branch.md` pointed at `.claude/scripts/framework/wait-for-ci.js`, which does not exist (disabled template, so it never fired), and both `merge-branch.md` and `prepare-beta.md` invoked the gate bare — the #2464 defect where a null filter lets `selectRun()` return the newest run repo-wide.
- **`js-yaml` promoted from a hoisted transitive of `jest` to a declared devDependency** (5.4.1), so the workflow regression tests cannot break on an unrelated `jest` bump.

## [0.16.0] - 2026-08-27

### Added
- **Real-run case studies for the engage-\* family** — worked examples under `Docs/case-studies/`, each cross-linked from its skill row in `README-DIST.md`: `engage-crucible` (LLM inference cost plateau), `engage-apothecary` (post-flight DVT differential) and `engage-forge` (observability onboarding redesign) (#262); `engage-prism` (B2B SaaS AI-features make-vs-buy) (#265); `engage-exocortex` (ANN search over 100M embeddings on a 64GB budget) (#266); `engage-chorus` (four-VP budget mediation) (#267); `engage-codex` (forensic-accountant mountain-town Act I) (#268); `engage-lexicon` (SaaS click-through arbitration under the California McGill rule) (#269); `debate-prism` (mid-cap enterprise SaaS buyback vs AI reinvestment) (#270); `spar-exocortex` (streaming-log dedup under a 512MB budget) (#271). The deploy pipeline now copies `Docs/` into the distribution repo and gates on a case-study placeholder-URL check.
- **`effort: high` declared across the engage/spar/debate skill family**, with the governing rule added to `SKILL-DEVELOPMENT-GUIDE.md` and a regression test pinning it (#263).

### Changed
- **The `ajv`-missing contract is now loud-optional for `engage-exocortex` and `engage-prism`** — this reconciles a contract that had diverged in *opposite* directions between this repository (#252 — hard-fail, exit `1`) and `rubrical-worker/idpf-praxis-dev#2562` (loud-optional, exit `0`). When Node is present but `ajv` is unresolvable the scripts no longer halt: they emit exactly one stderr warning naming the module and the consequence, report `"validation": "unavailable"` in the result envelope, and exit `0`. A genuine schema violation still exits `1`, and a missing schema file (`ENOENT`) keeps its own distinct branch and never borrows the `ajv` diagnostic. Recorded in `Construction/Design-Decisions/2026-08-18-ajv-contract-reconciliation.md`, which supersedes #252 on the `ajv`-missing branch only and leaves the rest of the No-Runtime Fallback Pattern standing. `spar-exocortex` deliberately retains its own hard-fail contract. (#275)
- **`codebase-analysis` 1.0.0 → 1.1.0** — new sections, backward compatible; see *Fixed* (#274).
- **`engage-chorus` stakeholder briefs render as Markdown tables** instead of embedded JSON (#272).
- **Electron skills dropped from the `defaultSkill` list** — `electron-cross-build` and `electron-development` are platform-category skills and no longer install by default (#264).
- Verbatim-prompt blockquotes standardized across every case study, with a regression test (#273).

### Fixed
- **`codebase-analysis` Tech Stack Detection had no defined output for a zero-match run** (#274) — the detection table carried thirteen file-pattern rows and no null branch, while the Confidence Levels ladder bottomed out at *Low — weak signals*, which still presumes a signal. Since `## Usage` mandates a "technology summary **with confidence**", a run that found no manifest had no honest answer available to it. Surfaced by a consumer artifact asserting a Go ecosystem "detected via `go.mod`" in a repository containing no `go.mod` at any depth. The procedure now defines an explicit **Empty result** branch (separating *no manifest* from *no evidence*, so secondary evidence can be reported without ever being attributed to a manifest), a **None** confidence rung, an explicit root-only **Search depth** statement covering the monorepo case, and an **Attribution rule** requiring every named technology to cite a file that was actually opened. `resources/tech-stack-detection.md` is reconciled so that extension evidence stays admissible but is never reportable as a manifest-derived detection.
- **Three high-severity advisories cleared in transitive dependencies** — `fast-uri` 3.1.2 → 3.1.6 (host confusion), `js-yaml` 3.14.2 → 3.15.2 (quadratic-complexity DoS), and `brace-expansion` 1.1.13 → 1.1.18. No `package.json` change was required: the advisories were published against an unchanged lockfile, and the superseded `fast-uri` pin had itself been added to patch an earlier advisory in the same package.

## [0.15.0] - 2026-05-17

### Added
- **6 new `/engage-*` cooperative-refraction skills** — broadens the engage-family beyond `/engage-prism` (business/marketing/finance) and `/engage-exocortex` (code/algorithm) into six new domains. Each refracts a question into N parallel subagent paths, enforces a domain-appropriate citation/artefact contract, and synthesizes a structured proposal: `engage-lexicon` (legal / policy / compliance — pre-emption analysis, jurisdictional citation discipline, #202); `engage-crucible` (scientific research / hypothesis generation — Bayesian prior-update, falsification gates, evidence-tier-weighted citations, `--offline` mode, #203); `engage-forge` (product / UX design exploration — artefact-first contract, paradigm-palette inspiration, mandatory audit + critique gates, #204); `engage-apothecary` (educational clinical reasoning — refusal-as-load-bearing-contract preflight, Bayesian pre/post-test reasoning, red-flag-advocate gate, strictly educational disclaimer, #205); `engage-codex` (narrative / screenplay / long-form structure — beat-sheet/scene-outline/character-arc/thematic-resonance artefact schemas, #206); `engage-chorus` (multi-stakeholder negotiation / mediation — stakeholder briefs + mediator output schema, #207). All ship with packaged zips, 3 worked examples each, and entries in `Skills/MAINTENANCE.md`'s "when to pick which" selector.
- **`spar-exocortex` skill — propose-attack-measure loop with execution-backed validation** — adversarial sibling to `/engage-exocortex`. Spawns proposer/attacker subagent pairs that produce diff-and-test artefacts (real executable code, not prose), runs them in an isolated workspace, and a judge subagent scores proposals against measured outcomes rather than projected ones. Adopts the no-runtime preflight + scoped-fallback pattern. (#216)
- **`/engage-exocortex` incremental refinements** — execution-phase enhancement: paths now produce real run artefacts under `examples/` (sliding-window-max algorithmic, rate-limiter architecture); complexity-class diversity enforced via `targetComplexity` + `invariantChoice` brief slots and `antiOverlapRules` in `cross-references.json`; paradigm-strategy tuples reclassified as advisory (no auto-routing); slim catalog reduces token budget while preserving the four core paradigms. (#215)

### Changed
- **No-Runtime Fallback Pattern (Pattern 4) rolled out across script-using skills** — invokable skills that depended on Node-based helper scripts now preflight for runtime availability and surface a scoped-fallback path with explicit "limited mode" messaging when Node is absent. Touches `engage-*` family preflights (#252), `json-validator` (#253), and `tdd-refactor-coverage-audit` (#254). Pattern formally documented in `SKILL-DEVELOPMENT-GUIDE.md`'s **No-Runtime Fallback Pattern** section so future skill authors adopt it by default. (#240, #251, #255)

### Fixed
- **4 skills brought into conformance with SKILL-DEVELOPMENT-GUIDE.md type-rule standards** (mechanical audit follow-up surfaced by `/fw-audit-skills` on 2026-05-16):
  - `electron-cross-build` (#256): added 3 injector typeRule fields (`disable-model-invocation: true`, `user-invocable: false`, `defaultSkill: true`).
  - `electron-development` (#257): same 3 injector typeRule fields.
  - `responsibility-gate` (#258): added `disable-model-invocation: true` (reference-skill contract — was being auto-invoked from description prior to fix).
  - `engage-prism` (#259): rephrased L411/L413 prose (`render each path` → `serialize each path`) to dodge the `provider-cli-invocation` drift-indicator regex collision; preserved markdown-rendering semantics. Output-contract test assertion updated to match.

## [0.14.1] - 2026-04-25

### Fixed
- **`build-skill-packages.js` produces spec-compliant ZIPs on Windows** — replaced the Windows PowerShell `Compress-Archive` branch with the cross-platform `archiver` package. The old branch produced backslash path separators (e.g. `docs\foo.md`), violating ZIP APPNOTE 4.4.17.1 and causing Claude Desktop's skill-upload validator to reject every Windows-built distributable zip with the misleading "Skill files must have a .skill, .zip, or .md file extension." error. One archiver-based code path now serves Windows, macOS, and Linux. New regression test inspects every `Skills/Packaged/*.zip` central directory and fails on any backslash entry. All 46 packaged zips rebuilt. (#238)

### Changed
- **8 invokable/reference skills refurbished to the JSON-driven config pattern** — `install-node` (#231); the five hosted-platform setup skills `digitalocean-app-setup`, `playwright-setup`, `railway-project-setup`, `render-project-setup`, `vercel-project-setup` (#232); `flask-setup` + `sinatra-setup` (#233); and the three invokable scaffold/integration skills `i18n-setup`, `postgresql-integration`, `sqlite-integration` (#234). Each skill bumped to v2.0.0; volatile knobs (CLI install commands, doctl/CLI subcommand templates, default ports, secret names, GitHub Action versions) moved to `resources/{skill}.config.json` validated by a sibling `.schema.json`; SKILL.md gains a mandatory Step 0 config re-read; companion `docs/{skill}-rationale.md` preserves the original prose during refurbishment.
- **External-orchestration audit pattern added to `/fw-audit-skills`** — new Step 3f (External-Orchestration Drift) checks that any skill declaring `externalOrchestration: true` in `.claude/local-metadata/skill-requirements.json` keeps its config keys aligned with what SKILL.md references. Schema entry + new section in `SKILL-DEVELOPMENT-GUIDE.md`. Design decision captured in `Construction/Design-Decisions/2026-04-25-external-orchestration-config-pattern.md`. (#235)

## [0.14.0] - 2026-04-24

### Added
- **Canonical skill category taxonomy with authoring-side label ownership** — introduces `.claude/local-metadata/skill-categories.json` (+ schema) as the single source of truth for category slugs AND display labels. Initial 9-slug taxonomy (`testing`, `code-quality`, `analysis`, `documentation`, `platform`, `api`, `database`, `devops`, `compliance`) with a deprecation/aliases map so renames (e.g., `problem-solving` → `analysis`) never break historical SKILL.md frontmatter. New `.claude/scripts/framework/skill-category-loader.js` centralizes load + resolve + alias routing; `build-skill-registry.js` enriches every registry entry with a canonical `category` slug and a `categoryLabel`. `SKILL-DEVELOPMENT-GUIDE.md` gains a **Skill Categories** section covering the list, slug naming rule, selection heuristic, and the expansion process (adding a new category is a JSON edit — no code changes to the generator, validator, or auditor). Design decision captured in `Construction/Design-Decisions/2026-04-24-skill-category-taxonomy-source-of-truth.md`. (#228)
- **`validate-skill-category.js` — category enforcement CLI** — new `.claude/scripts/framework/validate-skill-category.js` resolves a SKILL.md's category through the loader: exits 0 on canonical slugs, exits 0 with a `Deprecated alias` warning for aliases, exits 1 with skill path + value + reason on unknown slugs. Wired into `/skill-validate` Step 2.2 and `/fw-audit-skills` Step 3d so authoring-time drift fails at edit rather than at display. (#228)

### Changed
- **Registry generator fails fast on unknown category slugs** — `build-skill-registry.js` now resolves each skill's `category:` through `skill-category-loader.js` and exits 1 with a skill-by-skill list when any value is neither canonical nor aliased. Bad categories cannot reach the dist repo. (#228)
- **7 skills migrated to canonical category slugs** — `engage-exocortex` (`problem-solving` → `analysis`), `error-handling-patterns` + `resilience-patterns` (`development` → `code-quality`; reclassified from the proposal's default `platform` suggestion because both are programming-pattern references), `i18n-setup` + `seo-optimization` (`web` → `platform`), `install-node` + `responsibility-gate` (`setup` → `devops`). 46 skills now distributed across 9 canonical slugs; 0 skills on aliases (alias map remains as a safety net). (#228)
- **`/fw-audit-skills`, `/skill-validate`, `/fw-add-skill`, `/fw-edit-skill` load from `skill-categories.json`** — command specs updated to read categories from the new source of truth instead of the obsolete `validCategories` array in `skill-requirements.json`. Deprecated aliases now surface as `warn` findings naming the canonical replacement. (#228)

### Fixed
- **3 pre-existing failing test suites converted to proper jest form** — `tests/skills/build-skill-packages.test.js` (19 assertions → 9 jest tests), `Skills/tdd-process/tests/tdd-checklist.test.js` (custom runner → 10 jest tests), `Skills/tdd-refactor-coverage-audit/tests/test-coverage-audit.test.js` (custom runner → 22 jest tests). All three used a `tests.push()` + `process.exit()` harness that jest's worker-lifecycle reported as "suite failed to run" while the inner assertions all passed — producing false red on every full-suite run and defeating regression gates. Canonical `npm test` (jest --runInBand): 1039/1039 tests, 75/75 suites, 0 failures. (#230)
- **`.github/workflows/skill-ci.yml` drops the custom-runner step** — the CI workflow explicitly excluded `build-skill-packages` from the jest step and invoked it separately as `node tests/skills/build-skill-packages.test.js`, because the file was historically a standalone script. With the #230 conversion to describe/it blocks, the custom invocation fails with `describe is not defined`. Drop the special step; jest covers the whole `tests/skills/` tree uniformly. (#230)

### Deprecated
- **`validCategories` array in `skill-requirements.json`** — removed in favor of `.claude/local-metadata/skill-categories.json`. A `_validCategoriesNote` pointer is left in place. Tooling that still reads `validCategories` should migrate to `skill-categories.json` → `categories[].slug` + `aliases`. (#228)

## [0.13.1] - 2026-04-23

### Changed
- **`tdd-refactor-coverage-audit` promoted to a default skill** — `Skills/tdd-refactor-coverage-audit/SKILL.md` frontmatter flips `defaultSkill: false` → `defaultSkill: true`, adding the skill to the `defaultSkills` array in `.claude/local-metadata/skill-keywords.json` (now 11 default skills). `/work` Step 6a audit (3) coverage audit now runs in IDPF projects without per-project opt-in; the previous "Skipped coverage audit: tdd-refactor-coverage-audit skill not installed." notice no longer fires when the default skill set is installed. README-DIST description annotated accordingly. (#226)
- **`engage-prism` return-side validation + citation liveness spot-check** — primary agent now rejects zero-fetch subagent returns (patterns A/B) and re-dispatches once with a directive naming a specific primary-source URL from the research plan; a second zero-fetch tags the path `evidence-fabrication-risk` (behavioral) distinctly from `degradationEvidence="unverified"` (environmental). Synthesis surfaces fabrication-risk paths under a top-of-proposal banner and excludes them from any `convergent: true` claim. A per-path URL liveness spot-check (WebFetch against one citation per subagent) confirms reachability + publish-date sanity before the proposal is written; blatant publish-date mismatches trigger the same fabrication-risk tag. `proposal-template-schema.json` extended for the `fabricationRisk` flag; docs updated to describe the behavioral-vs-environmental distinction. (#220)
- **`debate-prism` subagent web-research enforcement** — parity import of the #220 return-side validation contract: zero-fetch advocate returns rejected + re-dispatched with a named primary-source URL; second zero-fetch tags the advocate `evidence-fabrication-risk`. Judge output schema extended with `perAdvocateFabricationRisk: {for, against}` which the judge MUST reference in `confidenceRationale` whenever either flag is set. Weakening-evidence URL live-verification runs before proposal generation; dead URLs or publish-date mismatches on the load-bearing weakening citation re-dispatch the judge once, then block the proposal with an explicit error rather than writing it with an unverified citation. (#221)
- **`argument-hint` frontmatter for `/engage-prism` and `/debate-prism`** — both SKILL.md files now surface every documented flag at skill registration time. Parity tests (`tests/skills/engage-prism-argument-hint-parity.test.js`, `tests/skills/debate-prism-argument-hint-parity.test.js`) assert frontmatter ↔ body Options-table flag parity in both directions, so adding or renaming a flag fails CI until both surfaces are updated. Docs for both skills reference the argument-hint as the flag-discovery surface. (#223, #224)
- **Shared `engage-*` scripts relocated post-v0.90 hub upgrade** — `match-signals.js` + input/config schemas moved to `scripts/skills-shared/` (project-owned, outside the symlinked framework territory that the v0.90 hub upgrade overwrote). `inline-shared-scripts.js` + drift test updated to read from the new path; `engage-prism` and `engage-exocortex` SKILL.md frontmatter restored with `sharedScripts:`; `MAINTENANCE.md` "Shared scripts (build-time inlining)" section points at the new path with the v0.90 rationale. Design decision captured in `Construction/Design-Decisions/2026-04-22-shared-scripts-relocated-post-v0.90.md`. (#225)

### Documented
- **`/engage-exocortex` has no web-research enforcement by design** — docs explain why `engage-exocortex` targets code/algorithm/architecture problems where path briefs are reasoning-only and do not require citations, so the #220 return-side validation machinery does not apply. (#222)

## [0.13.0] - 2026-04-22

### Added
- **debate-prism skill — adversarial-dialectic sibling to `/engage-prism`** — new invokable skill that spins up for/against subagent paths on a question, enforces a shared citation schema (cloned from `/engage-prism` for contract parity), and terminates with a judge-output schema requiring `weakeningEvidence`, `verdict`, and `flipConditions`. For/against briefs carry a citation-overlap contract so the two sides cannot lean on the same sources. Proposal template supports conditional disclaimers and round-history sections; a `--round-two` flag triggers a second judging round when the first verdict is unresolved. Ships with two narrative worked examples (`DEBATE-acme-stock-buy-current-prices`, `DEBATE-shut-consumer-focus-enterprise`), a "when to pick which" guide in `Skills/MAINTENANCE.md` distinguishing `/debate-prism` from `/engage-prism`, and a packaged zip. (#214)
- **Shared `match-signals.js` + build-time consumer inlining** — adds `.claude/scripts/shared/lib/match-signals.js` (with `match-signals-input-schema.json` and `match-signals-config.schema.json`) as the single source of truth for fuzzy keyword-to-signal matching across `/engage-prism` and `/engage-exocortex`. Consumers declare their dependency via `sharedScripts:` in `SKILL.md` frontmatter; `inline-shared-scripts.js` runs at build time (and in a new jest `globalSetup`) to copy the authoritative file into each consumer's `scripts/` directory. The `.min-mirror/` pipeline writes inlined copies too so the dist repo stays consistent. A drift test (`tests/skills/shared-script-inlining.test.js`) asserts byte-identity; an explicit CI step (`skill-ci.yml`) runs the inliner before tests. `MAINTENANCE.md` gains a shared-scripts section documenting the contract. Design decision captured in `Construction/Design-Decisions/2026-04-22-shared-scripts-inlining-mechanism.md`. (#209)
- **`--confirm-keywords` and `--structured-routing` flags for `/engage-prism`** — both flags default off; the pre-existing mandatory `AskUserQuestion` keyword-confirmation gate (solo-review friction) and the mandatory match-signals taxonomy routing (~15-file overhead producing labeled-only diversity) are now opt-in. Default flow: primary agent names paths in one sentence each and loads taxonomy entries only when genuinely useful. Pre-v0.13.0 behavior is fully recoverable via `--confirm-keywords --structured-routing`; the backward-compat recipe is recorded in `Skills/MAINTENANCE.md`. (#213)
- **`primarySourceClass` evidence-based anti-overlap for `/engage-prism`** — new field on each path brief (e.g., `primary-filing`, `practitioner-retrospective`, `quantitative-dataset`, `adversarial-bear-source`). The anti-overlap validator rejects runs where two paths share a primary source class — path diversity is now substantive (different evidence classes), not labeled (different paradigm/structure/strategy tuples). (#213)
- **Mandatory red-team path for directional `/engage-prism` questions** — when the question contains a stated recommendation direction ("should we X"), N automatically includes a bear path whose brief requires the strongest counter-case with citations the for-path did not use. Synthesis explicitly records whether the bear survived validation. (#213)
- **`convergent` flag + disagreement-audit phase in `/engage-prism` synthesis** — before writing the recommendation, synthesis enumerates where paths disagreed. If all paths agree across validated dimensions, the run is tagged `convergent: true` and surfaced as a user-visible note so consensus vs. groupthink becomes judgable, not hidden. (#213)
- **`examples` and `domains` codified as copy-as-is subdirectories** — `.claude/scripts/framework/minimize-config.json` adds `"examples"` and `"domains"` to `copyAsIsSubdirectories`; `isCopyAsIs()` extends its always-verbatim early-return so these subdirs bypass the `.md`-vs-type-minimizable check (same semantics as `docs/`). Codifies existing observed behavior and contract-protects contract-demonstration examples (output schemas, gate behaviors, citation shapes, refusal paths) and domain-scoped reference material against silent compression drift if the orchestrator's `.md` scope is ever widened. New test `tests/scripts/framework/minimize-helper-copy-as-is.test.js` pins the contract for invokable/reference skills. `minimize-files.md` Step 2 documentation enumerates all four copy-as-is subdirectories with per-subdir rationale. (#217)
- **Force-tracked `update-release-notes.js`** — adds `.claude/scripts/shared/update-release-notes.js` + `.claude/scripts/shared/lib/input-validation.js` to `.gitignore` force-track exceptions so the deploy-dist workflow can invoke them from a fresh clone of the dist repo. New `tests/workflows/deploy-dist-tracked-paths.test.js` asserts both paths ship. README gains a "Force-Tracked Hub-Managed Scripts" section documenting the pattern. v0.12.3 stub-release-body decision recorded in `Construction/Design-Decisions/`. (#210)

### Changed
- **`/engage-prism` proposal output slimmed** — signal-analysis table collapsed to a one-line footnote; raw subagent envelope JSON offloaded to a sibling `Proposal/PRISM-{slug}.audit.json` file so the main proposal stays decision-focused. Typical proposal size target < 8KB. Docs refreshed (`getting-started.md`, `proposal-format-guide.md`, `synthesis-guide.md`) to reflect the new default flow; new worked example `examples/PRISM-default-flow-should-we-expand-jp-saas.md` demonstrates source-class diversity, the bear path, and the convergent flag in action. (#213)
- **`/engage-exocortex` and `/engage-prism` declared as `sharedScripts:` consumers** — both SKILL.md files list `match-signals.js` (and matching input schemas) in their frontmatter. The inliner copies the authoritative hub version into each skill's `scripts/` at build; `.gitignore` excludes the inlined copies so local dev pulls fresh at build. (#209)

### Fixed
- **`Skills/debate-prism/docs/` tracked in git** — empty-dir regression guard: added `docs/getting-started.md` stub so the `docs/` subdir is tracked, preventing a CI failure where the packaging pipeline expected the directory to exist. Test asserts the file exists (`tests/skills/debate-prism-scaffolding.test.js`). (#214)

## [0.12.3] - 2026-04-20

### Added
- **engage-prism: OSS / dev-tool GTM signal coverage** — 5 new signals in `cross-references.json` (`oss-monetization-design`, `developer-tool-community-growth`, `solo-maintainer-unit-economics`, `devtool-content-seo-ia`, `product-led-licensing-enforcement`) with keyword, paradigm, structure, and strategy triples. Match-signals confidence on a representative OSS/dev-tool GTM query rises from 0.15 (fallback) to 1.0. Added paradigms `comparable-benchmark` and `policy-design` and strategy `driver-tree-with-sparse-priors`. New worked example `examples/PRISM-oss-monetization-sample.md`. `docs/research-plan-guide.md` gains a "Sparse-data unit economics" section. Closes the second-audience gap for builders/founders alongside the existing finance/marketing-analytics coverage. (#200)

### Changed
- **deploy-dist workflow: populate GitHub Release body from CHANGELOG** — `.github/workflows/deploy-dist.yml` now invokes `update-release-notes.js` from `cwd=dist` after `gh release create`, replacing the `"Skills distribution release $VERSION"` stub with the full per-version CHANGELOG section (promoted heading levels, Summary block, Full Changelog compare link). Missing CHANGELOG section logs a warning and leaves the stub in place; does not fail the deploy. Resets `origin` URL to the clean `https://github.com/rubrical-works/idpf-praxis-skills.git` before the script runs so `getRepoUrl()` does not embed `DIST_REPO_TOKEN` in the public compare link. Mirrors the praxis pipeline's dist-repo release-body step. (#201)

## [0.12.2] - 2026-04-20

### Changed
- **engage-prism / engage-exocortex: fuzzier keyword matching** — `match-signals.js` now normalizes hyphens/underscores to spaces on both user and signal keywords, and applies a light suffix strip (`s`, `es`, `ing`, `ed`, `al`, `ly`) in the 0.3 substring tier only, guarded by a ≥4-char residue rule. Exact (1.0) and word-boundary (0.7) tiers unchanged. Closes the mechanical-miss class where `"agriculture"` failed to reach `"agricultural commodities"` and `"next-quarter"` failed to reach `"next quarter"`. (#191, #192)
- **engage-prism: attempted-call evidence required for degraded reports** — a subagent setting `webResearch.performed = false` must now populate `webResearch.attemptedCalls[]` with ≥1 entry documenting an actual fetch attempt. Reports with `performed=false` and empty `attemptedCalls[]` are rejected as contract violations and re-dispatched once with an explicit "attempt at least one fetch" directive; if the retry still returns zero attempts, the report is accepted but tagged `degradationEvidence="unverified"` so synthesis deprioritizes it further. Touches `report-template.json`, `brief-template.json`, `synthesis-config.json`, `SKILL.md`. (#193)
- **engage-prism: recency gate + anchor corroboration + date-qualified queries** — new configurable `freshnessClass` arg (`geopolitical | market | general`; default `general`) with thresholds 24h/24h/72h. When a path's freshest cited anchor source exceeds the threshold, the path is rejected and re-dispatched once with a "fetch a source dated within the last {threshold}h" directive. Probability weights and price levels now require ≥2 independent-domain citations before driving synthesis (single-source anchors tagged `anchorEvidence="single-source"`). Subagent briefs instruct including `YYYY-MM-DD` or `last 24h` in ≥1 search query for time-sensitive entities. Gate failure after retry emits `⚠️ Recency-gate degraded: freshest citation Xh old (threshold Yh)` in the path Report — never silent. (#194)
- **engage-prism / engage-exocortex: fail-fast Node preflight** — both `SKILL.md` files now document a Preflight step that runs `node --version` before Step 0 / any workflow step. Missing node or version < 18 halts with an explicit error and install link (https://nodejs.org/); a new `Node missing or < 18` row appears in each Error Handling table. The `engage-prism` prerequisites section now points to nodejs.org directly instead of the previously unresolved `install-node` skill referral. Language mirrors between the two skills so they degrade identically. (#196, #197)

### Added
- `tests/skills/engage-prism/match-signals-fuzzy.test.js`, `tests/skills/engage-exocortex/match-signals-fuzzy.test.js` — fuzzier-matching unit tests covering separator normalization, suffix-strip hits, ≥4-char guard, and 1.0/0.7 tier regression.
- `tests/skills/engage-prism-attempted-calls.test.js`, `tests/skills/engage-prism-recency-gate.test.js` — contract tests pinning the attempted-call and recency-gate language across `report-template.json`, `brief-template.json`, `synthesis-config.json`, and `SKILL.md`.
- `tests/skills/engage-prism-preflight.test.js`, `tests/skills/engage-exocortex-preflight.test.js` — preflight contract tests (including cross-skill consistency check).

## [0.12.1] - 2026-04-19

### Changed
- **engage-prism: licensed-advice constraint softened** — `SKILL.md` now permits the synthesis agent to name specific securities, options, or positions when the user asks, provided outputs stamp the new Disclaimer template. Trade execution / order placement guard retained. Refusing to name securities when the user has acknowledged informational framing is now itself a contract violation. (#184)
- **engage-prism: signal catalog expanded** — added 5 new signals in `cross-references.json` (`geopolitical-risk-positioning`, `commodity-shock-exposure`, `sector-rotation-thesis`, `tactical-positioning-short-horizon`, `investment-tooling-discovery`) and broadened keywords on 3 existing signals (`scenario-stress-test`, `portfolio-allocation-decision`, `macro-trend-assessment`). Closes the geopolitical / commodity-shock / tactical-trade vocabulary gap that previously produced zero matches. (#185)
- **engage-prism: risk-aware anti-overlap rule** — new `antiOverlapRule` requires at least one chosen strategy to be `ev-vs-risk-framing` or `sensitivity-analysis` when the matched signal is in the scenario/shock family. New `scripts/anti-overlap-validator.js` encodes both conditional rules as a pure function. (#186)
- **engage-prism: graceful fallback on zero signal matches** — `match-signals.js` now emits `ok: true, fallback: true, confidence: 0.15` with a default `scenario-analysis / scenario-grid / ev-vs-risk-framing` path when no signal matches but a finance/macro allowlist term is present. Hard error preserved when no allowlist hit. `SKILL.md` instructs the subagent to acknowledge the low-confidence routing and ask one refinement question before proceeding. (#187)
- **engage-prism: markdown output contract** — `SKILL.md` now declares a user-facing output contract: synthesis agent MUST render each path as markdown (heading, narrative, bulleted findings, numbered citation footnotes, markdown tables) and MUST preserve raw JSON inside a `<details>` block for audit. Raw-JSON-in-primary-narrative is an explicit contract violation. New example `PRISM-output-contract-reference.md` demonstrates the shape. (#188)

### Added
- `tests/skills/engage-prism-disclaimer-contract.test.js`, `engage-prism-anti-overlap.test.js`, `engage-prism-fallback.test.js`, `engage-prism-output-contract.test.js` — 18 new structural/unit tests pinning the four contract changes above.

## [0.12.0] - 2026-04-19

### Added
- **engage-prism skill** — analytical-reasoning sibling to `engage-exocortex`. JSON-driven parallel analytical explorer with citation-first contract (mandatory `citation-schema.json`), domain-specific paradigms/strategies/structures, and 5 per-domain end-to-end examples with schema-conformant citations (competitor teardown, equity ticker, paid-search ROI, remote-work trend, EV-charging TAM). Includes `docs/` reference material and Node.js prerequisite documentation. (#176, #182)
- **install-node skill** — safe, guided Node.js installer. Detects existing Node and version managers (nvm/fnm/volta), recommends a single vetted package-manager command per platform (winget/brew/nvm), runs dry-run by default, and requires explicit responsibility acknowledgement before any execution path. Bootstrap does not itself require Node. (#179)
- **responsibility-gate shared-pattern skill** — reusable responsibility-acknowledgement gate contract referenced by `install-node` and rolled out to 12 install-capable skills (digitalocean-app-setup, electron-cross-build, flask-setup, i18n-setup, observability-setup, playwright-setup, postgresql-integration, railway-project-setup, render-project-setup, sinatra-setup, sqlite-integration, vercel-project-setup). (#180)
- **engage-exocortex: Node.js prerequisite documentation** — SKILL.md now declares the Node.js runtime prerequisite explicitly and routes to `install-node` when missing. (#178)

### Changed
- Regenerated all skill metadata (registry, keywords, schemas, public manifest) to include the 3 new skills. `Skills/MAINTENANCE.md` registry table updated to 45 skills.
- Re-minimized and repackaged affected skills in `.min-mirror/` / `Skills/Packaged/`.

## [0.11.1] - 2026-04-06

### Fixed
- **build-skill-packages: tests/ subdir leaked into distributed zips** — `build-skill-packages.js` now reads `excludedSkillSubdirectories` from `minimize-config.json` (same source as `minimize-helper.js`) and skips matching directory names when walking each skill for companion files. Resolves a config-script desync that landed in `d023e2f` and shipped silently in v0.11.0. Adds a regression test that asserts no excluded subdir entries appear in distributed zips. (#171)
- **SKILLS-manifest.json silent drift** — added `build-skills-manifest.js` that scans `Skills/*/SKILL.md` frontmatter and writes a deterministic manifest (alphabetized, preserves `$schema`/`version`/`renamed`/`deprecated`). Supports `--check` mode for CI gates. New `tests/skills/skills-manifest.test.js` (9 tests) asserts the manifest stays in sync with `Skills/` on disk. `/prepare-release` extension now runs the builder alongside the other metadata builders. One-time correction: `tdd-refactor-coverage-audit` is now present in the manifest (was missing in v0.11.0). (#174)

## [0.11.0] - 2026-04-06

### Added
- **tdd-refactor-coverage-audit skill** — new self-contained companion to `tdd-process` that mechanically audits whether source files added during a TDD cycle have paired tests. JSON-driven language conventions for 10 languages (TypeScript, JavaScript, Svelte, Python, Go, Rust, Ruby, Elixir, Java, C#) with optional project overrides via `framework-config.json` → `testCoverageAudit`. Pure Node, zero external deps, schema-validated, advisory-only (never blocks the TDD gate). 22 unit tests (#168)
- **tdd-process: refactor phase audit integration** — refactor phase gains a `required[]` checklist item invoking `tdd-refactor-coverage-audit` and a new `deepReferences[]` array containing both `tdd-refactor-phase` and the audit skill. `tdd-checklist-schema.json` accepts both legacy `deepReference` and new `deepReferences[]` (backwards-compatible). Soft-skip when audit script is absent. 10 unit tests covering schema fixtures and probe behavior (#169)
- **engage-exocortex: semantic relevance scoring** — `match-signals.js` output gains per-match `relevance` (0-1) and top-level `confidence` field. Scoring tiers: 1.0 exact, 0.7 word-boundary, 0.3 substring-only. Lets callers tier match quality without re-deriving from model judgment. 6 new unit tests (#165)
- **engage-exocortex: tension-to-path collapse guidance** — new step 1a in adaptive mode methodology. Rank tensions by solution divergence, combine interdependent tensions, map top N as primary differentiators with remainders as secondary variables, then verify anti-overlap on primaries. Includes a 4→3 worked example for parallel code review architecture (#166)
- **engage-exocortex: operational scoring dimensions** — synthesis-config.json gains `operationalDimensions` block (extensibility, operational simplicity, user transparency, cost predictability) and a new `operational-graft` hybridization question. SKILL.md gains a worked example where the graft changes the recommendation (#167)

### Changed
- **minimize-config: excludedSkillSubdirectories** — new config field lets `minimize-config.json` exclude per-skill subdirectories by name from `.min-mirror/` and distributed packages. Initial value `["tests"]` keeps test infrastructure out of user-facing zips while preserving it in source for CI

## [0.10.0] - 2026-04-05

### Added
- **engage-exocortex: helper scripts** — `match-signals.js` for keyword-to-signal matching with weighted score aggregation and top-N path selection; `load-entries.js` for selective entry loading from paradigms/structures/strategies with token budget estimation (#158)
- **engage-exocortex: keyword confirmation gate** — mandatory `AskUserQuestion` gate between problem parsing and signal matching; handles zero/single/multi-keyword flows, adjust/rephrase loops, and text-based fallback (#159)
- **engage-exocortex: adaptive fallback methodology** — three-tier match quality classification (strong/weak/none) with graceful degradation; weak-match anchoring with closest-neighbor supplementation; no-match tension-driven path definition preserving parallel exploration structure (#162)
- **engage-exocortex: input schema validation** — colocated JSON schemas for both helper scripts with ajv validation (graceful degradation if unavailable)
- Unit tests for `match-signals.js` (14 tests) and `load-entries.js` (12 tests)

## [0.9.1] - 2026-04-04

### Added
- **engage-exocortex: Opus model default** — subagents now spawn with `model: "opus"` by default regardless of parent session model; `--model` flag allows override for cost-conscious usage
- **engage-exocortex: model requirements docs** — getting-started guide updated with Model Requirements section, component-model table, and trade-off warning

### Fixed
- **SKILLS-manifest not deployed** — `SKILLS-manifest.json` and `SKILLS-manifest-schema.json` added to deploy-dist.yml "Copy root files" step so they reach the distribution repo

## [0.9.0] - 2026-04-04

### Added
- **SKILLS-manifest.json** — centralized manifest for all distributable skills with schema validation (`SKILLS-manifest-schema.json`), rename migration support via `renamed` blocks, and deprecation tracking
- **engage-exocortex: getting-started guide** — new `docs/getting-started.md` explaining how to use the skill, example questions, expected output, and tips for effective usage

### Changed
- **hal-2026 renamed to engage-exocortex** — skill directory, SKILL.md frontmatter, all internal references (docs, resources, schemas, registry, keywords, tests, .min-mirror, README-DIST, MAINTENANCE.md, SKILL-DEVELOPMENT-GUIDE), framework-config.json, .gitignore, and packaged zip all updated. Historical artifacts (CHANGELOG, PRD, Proposal) preserved with original names. Skill version bumped to 2.0.0.

### Fixed
- skill-versioning-e2e test hardcoded `1.0.0` for all non-test skills — now compares against original registry versions to support skills at any version

## [0.8.0] - 2026-04-03

### Added
- **hal-2026: software engineering domains** — expanded from 8 algorithmic-only paradigms to 31 paradigms (8 algorithmic + 23 SE), 22 structures (8 + 14), and 22 strategies (9 + 13) covering architecture, testing, deployment, security, and more
- **hal-2026: context gathering pre-step** — optional Step 0 detects architecture/design keywords and loads up to 3 relevant skills via `skill-context-map.json` to enrich signal extraction
- **hal-2026: exploration proposal generation** — new Step 5 writes a persistent `Proposal/HAL-{slug}.md` document capturing the full exploration lifecycle (signals, paths, reports, synthesis); opt-out via `--no-proposal`

### Fixed
- hal-2026 SKILL.md frontmatter `description` field converted from multi-line to single-line for parser compatibility

## [0.7.1] - 2026-04-03

### Fixed
- **Minimization pipeline gap** (#140) — non-`.md` files in `resources/` and `docs/` directories (JSON, JS, YAML, etc.) were silently dropped during minimization. `cmdCopyCompanionFiles()` now copies non-`.md` files from `copyAsIsSubdirectories` instead of skipping those directories entirely.
- Additional non-`.md` resource files discovered and copied across multiple skills (`.py`, `.rb`, `.yaml`, `.toml`, `.yml`)

### Changed
- SKILL-DEVELOPMENT-GUIDE.md updated to document that `resources/` supports any file type with hal-2026 example

## [0.7.0] - 2026-04-03

### Added
- **hal-2026 skill** — JSON-driven parallel solution explorer with structured decision matrix, schema-validated references, and selective loading for minimal token usage
- **json-validator: .gitignore support** (#119) — file discovery now parses `.gitignore` patterns to complement hardcoded exclusions
- **json-validator: schema override** (#120) — `--schema-override` flag and SKILL.md prompt workflow when `$schema` references a missing file; also fixed latent bug where `type:'missing'` schemas with non-null resolved path fell through to validateFile
- **$schema references** (#121) — added `$schema` to all project-owned JSON files; created `minimize-config-schema.json` and `framework-config-schema.json`; updated existing schemas to allow `$schema` property
- **docs/ minimization exclusion** (#125) — `docs/` subdirectory convention for human-readable skill documentation, always copied as-is during minimization
- Unit tests for minimization quality gate thresholds, json-validator gitignore parsing, and json-validator schema override

### Changed
- **Sliding-scale quality gate** (#116) — replaced step-function thresholds with a hyperbolic curve that smoothly scales from 100% (near-minimum 2KB files) to 82% floor (50KB+ files)
- CI workflow now runs `npm ci` before tests (required for ajv dependency)

### Fixed
- json-validator `isCopyAsIs()` now always returns `true` for `docs/` paths regardless of skill type
- Test runner uses `cwd: PROJECT_ROOT` instead of `NODE_PATH` env override for cross-platform CI compatibility

## [0.6.0] - 2026-04-02

### Added
- Destructive pattern detection (Category 5) in command-spec-audit skill
- `defaultSkill: true` for command-spec-audit — auto-installed in IDPF projects
- `deepReference` field in tdd-checklist.json for conditional skill loading
- LICENSE and SECURITY.md to dist repo
- CodeQL workflow to dist-workflows

### Changed
- Reclassified 5 skills to correct types: command-spec-audit (invokable→reference), codebase-analysis (invokable→reference+defaultSkill), bdd-writing (invokable→reference), observability-setup (invokable→educational), property-based-testing (invokable→educational)
- Type-aware resource minimization — resource `.md` files for invokable/reference types now AI-minimized
- Full `.min-mirror` reset with updated minimization pipeline
- Removed `reference` from `minimizeTypes` — reference skills now copied as-is

### Fixed
- Copyright year updated to 2026 in all skill LICENSE.txt files
- MAINTENANCE.md lastUpdated dates synced with SKILL.md frontmatter
- Removed audit-commands directory (incorrectly copied from dev repo)

## [0.5.0] - 2026-04-02

### Added
- `resources/HOWTO.md` for all 11 reference skills — usage guides for non-IDPF projects
- CodeQL code scanning workflow for dist repo
- SECURITY.md vulnerability disclosure policy for dist repo
- Dependabot config for GitHub Actions scanning on dist repo
- Branch protection (force-push/deletion blocked) on dist repo main
- CodeQL badge to README-DIST.md
- HOWTO.md check in `/fw-edit-skill` type-change cascading — prompts to create stub when switching to injector or reference
- Reference skill HOWTO template in SKILL-DEVELOPMENT-GUIDE.md
- Docker Development Skill proposal transferred from idpf-praxis-dev

### Changed
- Renamed `HOW-TO.md` to `HOWTO.md` across all skills and references (standard naming convention)
- `SKILL-DEVELOPMENT-GUIDE.md` now documents HOWTO requirement for both injector and reference skill types
- `/fw-add-skill` reference template now generates HOWTO stub (separated from educational template)
- Dist repo CI workflow and deploy step added

## [0.4.2] - 2026-04-02

### Added
- Tiered minimization thresholds based on source file size (<3KB: 98%, 3-5KB: 92%, 5-10KB: 88%, >10KB: 85%)
- Summary report step in `/minimize-files` pipeline

### Fixed
- `LICENSE.txt` now copied to `.min-mirror/` for all skills — was missing from deployed unpacked directories
- Replaced `px-manager` shorthand with `Praxis Hub Manager` across all documentation

## [0.4.1] - 2026-04-02

### Added
- `json-validator` invokable skill — validates JSON files against `$schema` references using Ajv (single file, `--all`, `--dir` modes)

### Fixed
- `fw-edit-skill` edit menu exceeded `AskUserQuestion` 4-option limit — consolidated 6 options to 4
- `fw-add-skill` injector template missing `resources/HOW-TO.md` generation
- README-DIST.md rewritten for dist repo audience (language, title, framework compatibility accuracy)
- Minimization pipeline now copies companion files (`.json`, `.js`) and non-standard subdirectories (`lib/`, `scripts/`) to `.min-mirror/` and packages

### Changed
- Skill count increased from 39 to 40

## [0.4.0] - 2026-04-02

### Added
- Skill type taxonomy — all 39 skills classified as injector, invokable, reference, or educational via `type` field in frontmatter
- `tdd-process` injector skill with `tdd-checklist.json` for structured TDD enforcement (RED/GREEN/REFACTOR gates + failure recovery)
- `resources/HOW-TO.md` for all 5 injector skills — usage guides for non-IDPF projects
- Type-aware minimization pipeline — injector and educational skills copied as-is, invokable and reference AI-minimized
- `/fw-add-skill` interactive skill scaffolding command
- `/fw-edit-skill` interactive skill editing with type-aware cascading updates
- `/fw-audit-skills` command for auditing skills against development guide
- Skill metadata regeneration as pre-phase-1 extension in `/prepare-release`
- `SKILL-DEVELOPMENT-GUIDE.md` with full type taxonomy, frontmatter reference, and HOW-TO template
- `README-DIST.md` with per-type skill tables and usage examples
- Frontmatter hints added to `/minimize-files` command spec
- Publish unpackaged skill directories to dist repo

### Changed
- Default skills reduced from 10 to 7
- Skill registry reads version from `package.json` instead of hardcoding
- Removed skill-catalog files (replaced by registry)
- Build script output moved from `metadata/` to `local-metadata/`

### Fixed
- Added `type` field and removed deprecated `invocationMode` from all 39 skills
- CRLF line ending handling in frontmatter parsers

## [0.3.1] - 2026-03-31

### Fixed
- Add 4 new build scripts to `deploy-dist.yml` workflow for dist repo deployment
- Relax `skill-versioning.test.js` from exact `1.0.0` to `>= 1.0.0` for version-bumped skills
- Document root cause of MAINTENANCE.md version drift during v0.3.0 release

### Changed
- Add dependency audit and cross-OS testing to `skill-ci.yml`

## [0.3.0] - 2026-03-31

### Added
- `build-skill-keywords.js` — generates `skill-keywords.json` from registry and curated data
- `build-skill-catalog-schema.js` — generates JSON Schema for skill catalog
- `build-skill-registry-schema.js` — generates JSON Schema for skill registry
- `build-skill-keywords-schema.js` — generates JSON Schema for skill keywords
- Unit tests for all 4 new build scripts (39 tests)

### Fixed
- Separate release creation from asset upload in `deploy-dist.yml`

## [0.2.1] - 2026-03-30

### Added
- Incremental minimization via `.last-run` timestamp tracking in `minimize-helper.js`
- `stamp-run` command writes ISO 8601 timestamp after successful minimization
- `changed` command lists files modified since last run (mtime comparison)
- `/minimize-files` Step 1 now detects changed files and skips unchanged ones

## [0.2.0] - 2026-03-30

### Added
- Minimization pipeline: `minimize-config.json`, `minimize-helper.js`, `validate-minimization.js`
- AI-driven two-pass minimization in `/minimize-files` command (85% quality gate)
- `build-skill-packages.js` now sources from `.min-mirror/Skills/` when minimized versions exist
- `/add-skill` command for scaffolding new skill directories with validation
- `.claude/local-metadata/skill-requirements.json` — machine-readable skill requirements
- `.claude/local-metadata/` directory (repo-owned, px-manager upgrade-safe)
- MAINTENANCE.md auto-generation step in `/minimize-files` (Step 7)
- Selective metadata deployment — only skill-related files deployed to dist repo
- `/minimize-files` integrated as pre-phase-1 extension in `/prepare-release`
- `.gitattributes` for LF line ending normalization

### Changed
- `deploy-dist.yml` copies only skill metadata (catalog, registry, keywords + schemas) instead of all `*.json`
- `deploy-dist.yml` generates and copies `skill-registry.json` alongside catalog
- `/skill-validate` now consumes `skill-requirements.json` for field validation

### Fixed
- CRLF line ending handling in frontmatter parsers (`build-skill-registry.js`) and all test files
- Synced `command-spec-audit` SKILL.md with upstream `idpf-praxis-dev`

## [0.1.0] - 2026-03-30

### Added
- Transfer 38 skill source directories and packages from idpf-praxis-dev
- Build and validation scripts for skill registry and catalog
- `build-skill-packages.js` with CLI interface and module exports
- `build-skill-registry.js` for generating skill-registry.json from SKILL.md frontmatter
- `build-skill-catalog.js` for generating distribution catalog with download URLs
- `validate-skill-version.js` for rejecting invalid skill versions
- `generate-checksums.js` for SHA-256 file integrity manifests
- `.github/workflows/skill-ci.yml` — CI workflow with Jest tests, concurrency groups, paths-ignore, and dependency caching
- `.github/workflows/deploy-dist.yml` — Distribution deployment to rubrical-works/idpf-praxis-skills
- `.github/workflows/deploy-skill.yml` — Individual skill deployment via skill/*/v* tags
- `Skills/MAINTENANCE.md` with skill registry table and versioning policy
- Post-tag deployment verification in `/prepare-release` (Steps 4.9-4.11)
- Project charter and lifecycle structure

### Fixed
- Removed framework-level tests that depend on hub symlink modules (CI migration artifact)
- Fixed skill-versioning-e2e.test.js to generate registry if missing in CI
- Fixed test parallelism issue with --runInBand for e2e version mutation tests
