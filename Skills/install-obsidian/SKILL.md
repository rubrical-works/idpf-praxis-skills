---
name: install-obsidian
description: Installs the Obsidian note-taking app on Windows, macOS and Linux with one recommended command per platform, as a dry run unless execution is requested and acknowledged. Use when a user asks how to install, update or uninstall Obsidian.
type: invokable
version: "1.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-28"
license: Complete terms in LICENSE.txt
category: devops
relevantTechStack: [obsidian, markdown, installer, winget, brew, flatpak]
copyright: "Rubrical Works (c) 2026"
allowed-tools: Read
---
# Install Obsidian
## When to Use This Skill
Someone setting up a Markdown knowledge base wants Obsidian installed, checked for a newer installer, updated or uninstalled.
Not covered: creating/migrating vaults, plugins, themes, Obsidian Sync or Publish, mobile installs, background update monitoring.
## Options
| Flag | Effect |
|------|--------|
| *(none)* | Dry run: detect, check, print the commands. Nothing on the system changes. |
| `--apply` | Run the printed commands, after both gates below. |
## Rules
- **Per-user by default:** a new install uses the config's `install` command (current user).
- **Never inside a project folder:** run config commands as written; add no target path from the working directory.
- **One copy:** when Obsidian is installed, work on that copy; never add a second.
- **Machine-wide copies:** when the config marks the copy `machineWide`, say before any confirmation that the change affects the whole machine and may need administrator rights.
- **Keep user data:** add no data-removal option. Vaults and app settings stay.
## Step 0 — Re-read Config
Read `resources/install-obsidian.config.json` from disk and validate it against `resources/install-obsidian.config.schema.json`. Take every command, package ID and URL below from the parsed config, not from memory. Missing or invalid → report and stop.
## Step 1 — Detect the Platform
`uname -s`: `Linux`, or `Darwin` (macOS). Starting `MINGW`, `MSYS` or `CYGWIN`, or `$OS` = `Windows_NT` → Windows. Under WSL, ask whether the user wants Obsidian on Windows or inside Linux.
Selects `platforms.windows`, `platforms.macos` or `platforms.linux`.
## Step 2 — Detect Obsidian
Read-only.
1. Run `managerCheck`.
2. Package manager present → run `installed.user.detect` and `installed.machine.detect`.
3. Neither finds a copy → run each `directInstallDetect` command. A hit is a **direct download** (not installed by this package manager).
4. Read the platform's `notes`; they can add a question to ask.
| Result | Next |
|--------|------|
| Not installed, package manager present | Step 4 with `prepare` and `install` |
| Installed through the package manager | Step 3 |
| Direct download | Point to `downloadPage` for installing or updating it; stop. A newer installer runs over the old one with no uninstall first. |
| Package manager absent | Point to `downloadPage`; stop. Do not install the package manager. |
## Step 3 — Check for a Newer Installer
Obsidian has two versions:
- The **app** updates itself, applying the update on restart when automatic updates are enabled.
- The **installer** (shell around the app, including Electron) is updated by running a newer one.
Run the copy's `checkUpdate` command and look for Obsidian in the output:
- **Listed:** a newer package is available. The package manager's recorded version can lag behind an app that updated itself, so this shows the installer is behind, not necessarily the app. Tell the user `installerVersionLocation` in Obsidian shows both versions.
- **Not listed:** the package manager has no newer version.
Then act on the request: `update`, `uninstall`, or report and stop. The check happens only when the skill runs.
## Step 4 — Show the Plan (Dry Run)
```
Obsidian plan
Platform:     <windows | macos | linux>
Detected:     <not installed | user copy | machine-wide copy>
Route:        <route>
Scope:        <this user | whole machine>
Commands:     <prepare commands, then the install, update or uninstall command>
Undo:         <the matching uninstall command, for an install>
```
Add the applicable `notes`. Without `--apply`, stop here and say how to run it.
## Step 5 — Responsibility Acknowledgement Gate
Implements `Skills/responsibility-gate/SKILL.md`. Applies before every install, update or uninstall run.
`AskUserQuestion`:
```
I'm about to <install | update | uninstall> Obsidian on your system. This skill does not persist your acknowledgement; you will see this prompt every time it proposes a change.

Do you accept responsibility for the change this skill will make to your installed applications and package manager settings?

Options:
  - "I accept responsibility — proceed"
  - "Decline — exit without changes"
```
Per-invocation, never persisted. Decline → report "Declined — no changes made." and stop. `AskUserQuestion` unavailable → print the plan, run nothing.
## Step 6 — Command Confirmation
A separate `AskUserQuestion`, never merged with the gate above. Quote every planned command exactly:
```
Run these exact commands?

  <commands>

Options:
  - "Yes, run them"
  - "No — exit without running"
```
"No" → report "Confirmation declined — no changes made." and stop.
## Step 7 — Run and Verify
Run the confirmed commands in order, allowing time for downloads. Stop at the first failure, report its output and the uninstall command; do not retry.
Then run the copy's `detect` command:
- After install or update it must find Obsidian: report the version shown; tell the user to open Obsidian and check `installerVersionLocation`.
- After uninstall it must find nothing.
Different result → report failure, never success.
## Behavior Note
Decline at the responsibility gate exits cleanly with no system changes.
