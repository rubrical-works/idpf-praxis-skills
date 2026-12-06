---
name: mermaid-cli-setup
description: Safe, guided installer for the official Mermaid CLI (mmdc) and the headless Chromium it renders through. Detects an existing mmdc and its version, prints the install command dry-run by default, requires the responsibility gate and a separate command confirmation before --apply runs anything, and verifies the install by rendering a bundled sample diagram to SVG.
type: invokable
version: "1.0.1"
frameworkCompatibility: ">=0.80.0"
lastUpdated: "2026-12-06"
license: Complete terms in LICENSE.txt
category: devops
relevantTechStack: [mermaid, mmdc, mermaid-cli, puppeteer, chromium, npm, node, installer]
keywords: [mermaid cli setup, install mmdc, mermaid cli, mmdc not found, render mermaid to svg, puppeteer chromium download, headless chromium shared libraries]
copyright: "Rubrical Works (c) 2026"
---
# Mermaid CLI Setup — Safe, Guided mmdc Installation
Installs and verifies the official Mermaid CLI, `mmdc`, and the Puppeteer headless Chromium it renders through. `mermaid-uml` uses `mmdc` when present and never installs it.
**No executable install logic ships.** It orchestrates `Bash` and `AskUserQuestion` in a detect-first, act-second workflow.
## Options
| Flag | Description | Default |
|------|-------------|---------|
| `--apply` | Run the install command after the responsibility gate and the command-confirmation prompt both pass. Without it the skill prints the command and runs nothing. | *(dry-run)* |
| `--verify` | Skip install and run only the Step 7 render check against the `mmdc` on PATH. Read-only apart from a temp directory it removes. | *(off)* |
## Step 0 — Re-read Config (MANDATORY)
Read `resources/mermaid-cli-setup.config.json` from disk at the start of every invocation and validate it against `resources/mermaid-cli-setup.config.schema.json`. The config is the source of truth for every volatile value (package name, `mmdc` majors, Node floor, command templates) — never memory or a prior run.
Steps name config values by JSON path (e.g. `platforms.linux.installCommand`). A value the config lacks is a skill defect — report and stop; never invent a fallback.
Config missing or failing validation → report `mermaid-cli-setup config missing or fails schema validation — skill cannot proceed.` and exit.
## Step 1 — Detect Platform and Prerequisites
Platform: `windows`, `macos` or `linux` (keys under `platforms`). `uname -s` prints `Darwin`/`Linux`; on Windows check `$OS` (`Windows_NT`) or `$WINDIR`.
Run `prerequisites.nodeDetectCommand` and `prerequisites.npmDetectCommand`. Either missing, or Node below `prerequisites.nodeMinimumVersion` → report what was found, route the user to the `prerequisites.installNodeSkill` skill, and stop without proposing an install. These probes are read-only.
## Step 2 — Detect mmdc
Run the read-only probes and report both:
- **On PATH:** `detect.locateCommand.<platform>` — report the first path it prints, or `not on PATH`.
- **Version:** `detect.versionCommand` — parse with `mmdc.versionPattern`, record the major.

| Detected | Action |
|---|---|
| `mmdc` on PATH, major in `mmdc.supportedMajors` | Report `mmdc <version> already installed at <path> — supported; no changes made.` Offer the Step 7 verification on request, then STOP. |
| `mmdc` on PATH, major not in `mmdc.supportedMajors` | Report the version as unsupported and continue to Step 3 to propose `mmdc.targetMajor`. |
| `mmdc` not on PATH | Report `mmdc not on PATH` and continue to Step 3. |

The first row makes no system change.
## Step 3 — Dry-Run Output
Take `platforms.<platform>.installCommand` and `platforms.<platform>.uninstallCommand`, replace `{package}` with `package.name` and `{major}` with `mmdc.targetMajor`, and print:
```
Mermaid CLI Install (dry-run)
-----------------------------
Platform:        {windows | macos | linux}
Node / npm:      {versions}
Detected mmdc:   {version at path | not on PATH | unsupported version}
Target major:    {mmdc.targetMajor}

Command to run:
  {the substituted install command, copy-pasteable}

Uninstall command (keep this):
  {the substituted uninstall command}

Notes:
  - {each entry of platforms.<platform>.notes}
```
Without `--apply`, stop here: nothing installed, downloaded or written. The user may run the command themselves or rerun with `--apply`.
With `--apply`, Steps 4 and 5 are **two separate prompts, in that order, never bundled** into one question. Declining either exits with zero system changes.
## Step 4 — Responsibility Acknowledgement Gate
Implements the pattern defined in the `responsibility-gate` skill. See `Skills/responsibility-gate/SKILL.md` for the full contract.
- **When this fires:** with `--apply`, before installing the Mermaid CLI and the headless Chromium its Puppeteer peer downloads.
- **What is asked:** acceptance of responsibility for the global npm package, the browser download into the Puppeteer cache, and the resulting change to what `mmdc` resolves to on PATH.
- **On decline:** exit cleanly; report `Declined — no changes made.`; make no system changes.
- **Persistence:** per-invocation; the gate re-fires on every subsequent run.

`AskUserQuestion` unavailable → print the Step 3 output, state that the gate could not fire, and stop without running anything.
## Step 5 — Command Confirmation Gate
A second `AskUserQuestion`, only after Step 4 is accepted, quoting the exact command:
```
Run this exact command?

  {the substituted install command}

Options:
  - "Yes, run this command"
  - "No — exit without running"
```
- **Yes** → Step 6.
- **No** → exit cleanly; report `Declined — no changes made.`; run nothing.
## Step 6 — Execute (only if `--apply` AND both gates passed)
Run the confirmed command via `Bash` with a generous timeout (Chromium download can take minutes). Failure → report exit code and output tail, point at Common Errors, restate the uninstall command; no automatic retry. Success → Step 7.
## Step 7 — Verify
Runs after Step 6, after Step 2's "already installed" report on request, and alone with `--verify`.
1. Re-run `detect.versionCommand` and record the version.
2. Create a fresh temp directory (e.g. `mktemp -d`; on Windows, a new folder under `%TEMP%`).
3. Substitute `{input}` with the absolute path of `verify.sampleFile` (resolved against this skill's directory) and `{output}` with `verify.outputFileName` inside the temp directory, then run `verify.renderCommand` with a timeout (two minutes is ample; the first render starts Chromium). A timeout counts as FAIL.
4. Apply `verify.successCheck` to the output file.
5. Remove the temp directory, whether the render passed, failed or timed out.

Report one of:
```
mmdc verification: PASS — {version} rendered the sample diagram to SVG.
```
```
mmdc verification: FAIL — {version or "mmdc not found"}
  {mmdc's error output, quoted verbatim}
See Common Errors.
```
On FAIL, quote mmdc's stderr verbatim; never call an install successful when verification fails. For the Linux sandbox error under Common Errors, retry once with `verify.renderCommandWithPuppeteerConfig`, writing `troubleshooting.noSandboxPuppeteerConfig` to a JSON file in the same temp directory for `{puppeteerConfig}`, and say the retry ran without the sandbox.
## Common Errors
Any fix that installs or downloads is an execution path: present the Step 4 and Step 5 gates first, as for the main install.
### Chromium download failed
**Symptoms:** the install (Step 6) ends with a Puppeteer error about downloading or extracting the browser, or Step 7 fails with `Could not find chrome-headless-shell (ver. <version>)` — mmdc renders through Puppeteer's headless shell build, not full Chrome.
**Causes:** proxy/firewall blocking the download host, an interrupted download leaving a partial cache, or `PUPPETEER_SKIP_DOWNLOAD` set.
**Fix:**
1. When a proxy is needed, set the variables in `troubleshooting.proxyEnvironmentVariables` in the shell before retrying.
2. Check that `PUPPETEER_SKIP_DOWNLOAD` is not set.
3. Delete the partial cache at `troubleshooting.puppeteerCacheLocations.<platform>`.
4. Run `troubleshooting.globalRootCommand`, substitute its output for `{globalRoot}` and `package.name` for `{package}` in `troubleshooting.chromiumReinstallCommand`, run it, then repeat Step 7. It runs the `puppeteer` bin of the Puppeteer installed as mmdc's peer, so the browser build matches what mmdc expects; never substitute an unpinned `npx puppeteer` (it can fetch a newer Puppeteer and a different build). If npm answers `npx canceled due to missing packages and no YES option`, mmdc's Puppeteer is missing: `--no` refused to fetch another one. Reinstall the package (Step 6) instead.
### Missing Linux shared libraries
**Symptoms:** Step 7 fails on Linux with `error while loading shared libraries: <name>.so: cannot open shared object file` (often `libnss3.so`, `libgbm.so.1` or `libasound.so.2`), typically on a minimal server or container image.
**Fix:** quote the missing library name from mmdc's error, then propose `troubleshooting.linuxSharedLibraries.debian` (Debian/Ubuntu) or `troubleshooting.linuxSharedLibraries.fedora` (Fedora/RHEL), and read `troubleshooting.linuxSharedLibraries._note` for package renames. They need `sudo` — say so before the gates. Then repeat Step 7.
### No usable sandbox (Linux, root or container)
**Symptoms:** Step 7 fails with `No usable sandbox!` or `Running as root without --no-sandbox is not supported`. Chromium prints both on launch; mermaid-cli records them, with the `--no-sandbox` Puppeteer config workaround, in its Linux sandbox doc: https://github.com/mermaid-js/mermaid-cli/blob/12.2.0/docs/linux-sandbox-issue.md
**Fix:** Step 7 retries once with `verify.renderCommandWithPuppeteerConfig` and `troubleshooting.noSandboxPuppeteerConfig`. Disabling the sandbox is acceptable only for trusted diagram sources — tell the user.
### `mmdc` not found after a successful install
**Fix:** npm's global bin is not on PATH. Read `platforms.<platform>.notes`, open a new shell, repeat Step 2.
## Important Constraints
- **Dry-run by default.** Nothing runs without `--apply`.
- **Two independent gates.** Responsibility gate and command confirmation are separate prompts, per-invocation, never persisted.
- **Detect first.** A supported `mmdc` already on PATH is reported and left alone.
- **Never `sudo` the global install.** A permission error is routed to the `install-node` skill, not escalated.
- **Config is the source of truth.** SKILL.md restates no package name, version or command from the config; a version refresh is a JSON edit plus a `lastUpdated` bump.
## Reference Files
| File | Purpose |
|---|---|
| `SKILL.md` | Workflow, gates and troubleshooting. |
| `resources/mermaid-cli-setup.config.json` | Package name, supported and target majors, Node floor, command templates. Re-read at every invocation. |
| `resources/mermaid-cli-setup.config.schema.json` | JSON Schema validating the config. |
| `resources/sample.mmd` | The diagram Step 7 renders. |
| `LICENSE.txt` | MIT license. |
