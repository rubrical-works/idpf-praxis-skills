---
name: install-go
description: Safe, guided installer for the Go toolchain and golangci-lint. Detects existing Go, golangci-lint and version managers, recommends one vetted package-manager command per platform, runs dry-run by default, and requires an explicit responsibility acknowledgement before any execution path. Use when go or golangci-lint is missing from PATH, when a go-test, go-vet, go-test-race, go-build or golangci-lint suite cannot run, or when asked to install or update Go.
type: invokable
version: "1.0.1"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-23"
license: Complete terms in LICENSE.txt
category: devops
relevantTechStack: [go, golang, golangci-lint, goenv, gvm, winget, brew, apt, installer]
copyright: "Rubrical Works (c) 2026"
---
# Install Go — Safe, Guided Go and golangci-lint Installation
## Purpose
Installs `go` (go-test, go-vet, go-test-race, go-build suites) and `golangci-lint`. Detects what is present, recommends one vetted command per tool from `resources/install-go.config.json`, executes only with `--apply` after a responsibility acknowledgement and a command confirmation. No scripts: uses `Bash` and `AskUserQuestion`, so it runs with no Go and no Node.
## When to Use This Skill
- A test runner or `/charter` reports `go` or `golangci-lint` missing from PATH.
- A user asks to install or update Go or golangci-lint.
- A user wants to remove a Go or golangci-lint install this skill created.
Not for: managing Go versions after install (use the version manager directly), installing Go modules or project tools other than golangci-lint, or a session with no `AskUserQuestion` (report the commands and stop).
## Options
| Flag | Description | Default |
|------|-------------|---------|
| `--apply` | Execute after both gates pass; without it, print commands only. | dry-run |
| `--tool <go\|golangci-lint\|both>` | Which tool to install. | `both` |
| `--version <spec>` | Go version: `stable` or an explicit `X.Y.Z`. | `stable` |
| `--scope <user\|system>` | Linux archive install directory: `go.platforms.linux.archive.userInstallDir` or `systemInstallDir`. `system` needs sudo. | `user` |
| `--force-manager <name>` | Use this route instead of the detected one: a `goVersionManagers.preferenceOrder` entry or a platform `primaryRoute`. | auto |
## Step 0 — Re-read Config
Read `resources/install-go.config.json`; validate against `resources/install-go.config.schema.json`. Use only parsed config values. A missing needed value is a skill defect: report and stop.
## Step 1 — Detect Platform
`uname -s` → `Linux`/`Darwin`; on Windows check `$OS` for `Windows_NT`. Record `linux`, `macos` or `windows` (keys under `goPlatforms`) and architecture (`uname -m` → feed `arch`: `x86_64` → `amd64`, `aarch64`/`arm64` → `arm64`).
## Step 2 — Detect Existing Tools
```bash
go version
command -v go
golangci-lint --version
command -v golangci-lint
```
Resolve the target Go version: fetch `go.resolveFrom`, take the first entry with `stable: true`; on fetch failure use `go.fallbackVersion`. If the resolved minor is not in `go.supportedMinors`, warn the config is stale.
Existing Go is **acceptable** when its minor is in `go.supportedMinors` (or matches `--version` exactly); golangci-lint when its major matches `golangciLint.pinnedVersion`. Drop each acceptable tool from the plan; nothing left → stop.
## Step 3 — Detect Go Version Managers
Run each `detectCommand` in `goVersionManagers.preferenceOrder`; first present wins and Go installs through it, never as a parallel system Go. Name the sources from the config's `_note`.
## Step 4 — Decide Routes
**Go:**
| Condition | Route |
|---|---|
| Version manager present | `goVersionManagers.<manager>.installCommand` |
| Linux | `goPlatforms.linux.archive`: download, verify, install, PATH line |
| macOS | `goPlatforms.macos.brew.installCommand` |
| Windows | `goPlatforms.windows.winget.installCommand` |
| `--force-manager` | The named route |
**golangci-lint:** `golangciLint.platforms.<platform>.primaryRoute`, installed after Go (the binary script writes to `$(go env GOPATH)/bin`). When `golangciLint.requiresGo` is true and Go is neither present nor planned, stop: Go comes first.
Never pipe a download into a shell: write to disk, check (`verifyCommand` / `verifyGuidance`), run only after Step 7.
## Step 5 — Dry-Run Output
Substitute `{version}`, `{arch}`, `{filename}`, `{downloadBase}`, `{installDir}`, `{packageId}`, `{scriptUrl}` and `{pinnedVersion}` from config and detected state, then print. `{goBinDir}` is the directory the `go` executable is reached through, which the installing shell may not have on `PATH`: when this run installs Go, the Go route's `goBinDir` (every Go route declares one; substitute it before `{installDir}` and `{version}`); when Go is already present, the directory of the Step 2 `command -v go`. When this run installs Go by a route that declares an `activateCommand`, write each command that holds `{goBinDir}`, the golangci-lint uninstall command included, as `<activateCommand> && { <command>; }`. No placeholder is left in a printed command: a `goBinDir` such as `$(goenv root)/shims` is a shell expression that stays part of the command and resolves when it runs, so the command can be printed and confirmed before Go is installed.
```
Recommended Install
-------------------
Platform:        {linux | macos | windows} ({arch})
Detected Go:     {version | none}   Manager: {goenv | gvm | none}
Detected lint:   {version | none}
Target Go:       {version}          Scope: {user | system}

Commands to run, in order:
  {each substituted command, one per line}

Uninstall commands (keep these):
  {the matching uninstallCommand for each route}

Notes:
  - {each _note on the chosen routes}
```
A route with no `uninstallCommand` is a config defect: refuse it. Without `--apply`, stop here with no system change.
## Step 6 — Responsibility Acknowledgement Gate
Implements `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** with `--apply`, before any download or install.
- **What is asked:** acceptance of responsibility for installing Go and/or golangci-lint, the files written under the install directory and `$(go env GOPATH)/bin`, and the PATH change in `goPlatforms.linux.archive.pathFile` or made by the package manager.
- **On decline:** exit cleanly; report `Declined — no changes made.`
- **Persistence:** per invocation; fires again on every run.
## Step 7 — Command Confirmation Gate
After Step 6 is accepted, a second `AskUserQuestion` quoting Step 5's exact commands. Options: `Yes, run these commands`, `No — exit without running`, `Let me edit the commands first`. An edited command goes back through Steps 6 and 7 before it runs. Declining reports `Confirmation declined — no changes made.`
## Step 8 — Execute
Only with `--apply` and both gates passed. Run Step 5's commands in order through `Bash`, each exactly as confirmed in Step 7, generous timeout. Each is self-contained: nothing left to fill in or join, none relying on a `PATH` change from an earlier call. Linux archive route: stop when the computed sha256 differs from the feed's. On any failure, report it with the uninstall commands for whatever already ran; do not retry.
## Step 9 — Verify
The installing shell's `PATH` has not changed, so call each new tool by path, with `{goBinDir}` as in Step 5; when the Go route declares an `activateCommand`, run it as the first line of the block:
```bash
"{goBinDir}/go" version
gopath="$("{goBinDir}/go" env GOPATH)"
echo "$gopath"
[ -n "$gopath" ] && "$gopath/bin/golangci-lint" --version
```
Run only the lines for tools in the plan (the golangci-lint line needs the `gopath` line). golangci-lint from `brew` is not in the GOPATH bin directory: verify it with `golangci-lint --version`, since `brew`'s bin directory is already on `PATH`.
Report each version and path; restate uninstall commands. A tool missing from PATH in a new shell is not a success: name the config's PATH line and file. Suggest re-running blocked suites.
## Discouraged Routes
`goPlatforms.<platform>.discouraged` and `golangciLint.discouraged` list routes with a `reason` (e.g. `go install` for golangci-lint). If asked for one, quote the reason and confirm first.
## Error Handling
| Situation | Response |
|---|---|
| Config missing or fails schema validation | `install-go config missing or fails schema validation — skill cannot proceed.` → exit |
| `AskUserQuestion` unavailable | Print Step 5's output, state the gates could not fire, run nothing |
| Checksum mismatch | Delete the downloaded archive, report both sums, stop |
| `--scope system` without sudo | Report it and offer `--scope user` |
| golangci-lint requested, no Go | Stop: Go comes first |
| Resolved Go minor not in `supportedMinors` | Warn the config is stale; use `go.fallbackVersion` |
## Constraints
- No pipe-to-shell; download, verify, then run.
- Dry-run by default; `--apply` is required to execute.
- User scope by default; `--scope system` is opt-in.
- Uninstall commands printed with every install.
- Config is the source of truth: a new Go release or golangci-lint version is a JSON edit plus a `lastUpdated` bump.
- Decline at the responsibility gate exits cleanly with no system changes.
## Reference Files
- [resources/install-go.config.json](resources/install-go.config.json) — every volatile value; read at Step 0.
- [resources/install-go.config.schema.json](resources/install-go.config.schema.json) — validates the config at Step 0.
