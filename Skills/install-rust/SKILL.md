---
name: install-rust
description: Safe, guided installer for the Rust toolchain through rustup. Detects existing rustc, cargo and rustup, recommends one vetted command per platform, runs dry-run by default, and requires an explicit responsibility acknowledgement before any execution path. Use when rustc, cargo or rustup is missing from PATH, when a cargo-test, cargo-clippy or cargo-build suite cannot run, or when asked to install or update Rust.
type: invokable
version: "1.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-20"
license: Complete terms in LICENSE.txt
category: devops
relevantTechStack: [rust, cargo, rustup, rustc, clippy, winget, brew, installer]
copyright: "Rubrical Works (c) 2026"
---
# Install Rust — Safe, Guided Rust Toolchain Installation
## Purpose
Installs the toolchain a Rust project's verification suites need: `rustc`, `cargo` and, in the default profile, `clippy` and `rustfmt`. Detects what is present, recommends one vetted command from `resources/install-rust.config.json`, executes only with `--apply`, after a responsibility acknowledgement and a separate command confirmation. Ships no scripts; uses `Bash` and `AskUserQuestion`, so no Node is needed.
## When to Use This Skill
- A test runner or `/charter` reports `rustc`, `cargo` or `rustup` missing from PATH.
- A user asks to install or update Rust, or to remove a Rust install this skill created.
Not for: toolchain management after install beyond the update command (use `rustup`), cargo subcommands or crates, or a session with no `AskUserQuestion` (report the commands and stop).
## Options
| Flag | Description | Default |
|------|-------------|---------|
| `--apply` | Execute after both gates pass. Without it the skill prints the commands and changes nothing. | dry-run |
| `--channel <name>` | The toolchain to make the default, as a rustup toolchain name. | `rust.channel` |
| `--profile <name>` | A name from `rust.profiles`. | `rust.profile` |
| `--route <name>` | Use this route instead of the platform's `primaryRoute`: `script`, `brew` (macOS) or `winget` (Windows). | auto |
## Step 0 — Re-read Config
Read `resources/install-rust.config.json` from disk. Validate against `resources/install-rust.config.schema.json`. Use only values from the parsed config in subsequent steps; do not rely on memory or prose values. A value a step needs that the config lacks is a defect in this skill: report it and stop.
## Step 1 — Detect Platform
`uname -s` gives `Linux` or `Darwin`; on Windows, check `$OS` for `Windows_NT`. Record `linux`, `macos` or `windows` (the keys under `platforms`).
## Step 2 — Detect Existing Tools
Run each command in `detect.commands`, and `command -v` for each tool, and report what is found:
- **`rustup` present:** the plan is `rustup.updateCommand`, not a second install. Report the `rustc` and `cargo` versions it provides.
- **`rustc` or `cargo` present without `rustup`:** report where each was found and ask with `AskUserQuestion` whether to install rustup anyway or stop. Never assume the existing install can be replaced.
- **Nothing present:** continue to Step 3.
## Step 3 — Decide Route
| Condition | Route |
|---|---|
| `--route` given | The named route |
| Linux or macOS | `rustup.script` |
| Windows | `platforms.windows.winget` |
`--route brew` uses `platforms.macos.brew`: needs `brew --version` to succeed, adds `pathLine` (the formula is keg-only), runs `postInstallCommand` after install. The winget route runs rustup's own installer with its silent switches, so `--channel` and `--profile` do not reach it; for another channel, run `platforms.macos.brew.postInstallCommand` afterwards.
On Windows, state `platforms.windows.winget.prerequisite` before the plan: the skill cannot check it.
Never pipe a download into a shell. Write the script to disk with `rustup.script.downloadCommand`, read it (`verifyGuidance`), run it only after Step 6.
## Step 4 — Dry-Run Output
Substitute `{scriptUrl}`, `{profile}`, `{channel}` and `{packageId}` from the config and options, then print:
```
Recommended Install
-------------------
Platform:        {linux | macos | windows}
Detected rustup: {version | none}   rustc: {version | none}   cargo: {version | none}
Route:           {script | brew | winget | update}
Toolchain:       {channel}   Profile: {profile}

Commands to run, in order:
  {each substituted command, one per line}

Uninstall commands (keep these):
  {the route's uninstallCommand}

Install locations:
  {locations.rustupHome, locations.cargoHome and locations.binDir for the platform; skip a null value}

Notes:
  - {each _note on the chosen route that applies to the user's choice}
```
A route with no `uninstallCommand` is a config defect: refuse it. Without `--apply`, stop here with no system change.
## Step 5 — Responsibility Acknowledgement Gate
Implements the pattern defined in the `responsibility-gate` skill. See `Skills/responsibility-gate/SKILL.md` for the full contract.
- **When this fires:** with `--apply`, before any download or install.
- **What is asked:** acceptance of responsibility for installing Rust, the files written under the rustup and Cargo home directories, and the PATH change the installer or package manager makes.
- **On decline:** exit cleanly; report `Declined — no changes made.`
- **Persistence:** per invocation; fires again on every run.
## Step 6 — Command Confirmation Gate
A second `AskUserQuestion`, only after Step 5 is accepted, quoting the exact substituted commands from Step 4. Options: `Yes, run these commands`, `No — exit without running`, `Let me edit the commands first`. An edited command goes back through Steps 5 and 6 before it runs. Declining reports `Confirmation declined — no changes made.`
## Step 7 — Execute
Only with `--apply` and both gates passed. Run Step 4's commands in order through `Bash`, with a generous timeout. On any failure, report it with the uninstall command for whatever already ran; do not retry.
## Step 8 — Verify
Run `detect.commands` again, and `cargo clippy --version` when the profile is `default`. Report each installed version and `locations.binDir`, and restate the uninstall command. A tool still missing from PATH in a new shell after a reported success is not a success: name the bin directory and say the shell may need restarting. Suggest re-running the blocked suites.
## Error Handling
| Situation | Response |
|---|---|
| Config missing or fails schema validation | `install-rust config missing or fails schema validation — skill cannot proceed.` → exit |
| `AskUserQuestion` unavailable | Print Step 4's output, state the gates could not fire, run nothing |
| `--profile` not in `rust.profiles` | Report the allowed names and stop |
| `--route brew` without brew | Report it and offer the platform's primary route |
| Download fails | Report the error and stop; nothing was run |
| Existing `rustc` without `rustup`, user declines | Exit cleanly; report `Declined — no changes made.` |
## Constraints
Decline at the responsibility gate exits cleanly with no system changes.
## Reference Files
- [resources/install-rust.config.json](resources/install-rust.config.json) — every volatile value; read at Step 0.
- [resources/install-rust.config.schema.json](resources/install-rust.config.schema.json) — validates the config at Step 0.
