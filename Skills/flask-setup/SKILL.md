---
name: flask-setup
description: Sets up a Python Flask development environment for beginners, with virtual environment creation, verification and troubleshooting. Use when starting a Flask web app or API, or when a beginner asks how to set up Flask or start a Flask project.
type: invokable
version: "2.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-26"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [flask, python, virtualenv, pip]
copyright: "Rubrical Works (c) 2026"
---
# Flask Setup for Beginners
## Step 0 — Re-read Config (MANDATORY)
Read `resources/flask-setup.config.json` from disk at the start of every invocation and validate it against `resources/flask-setup.config.schema.json`: use the `json-validator` skill when it is installed; otherwise read both files and confirm that every field the schema lists under `required` is present with the type the schema gives.
If the config file is missing, is not valid JSON or fails validation, stop: report the error and change nothing.
The config is the source of truth for the Python version floor and fallback, per-platform virtual environment create and activate commands, starter packages and verification commands. SKILL.md does not repeat those values; steps name the config fields.
## Instructions for ASSISTANT
Run the steps yourself, in order (each depends on the last); the STEP 2 gate precedes the first installing command.
- **Yours to judge:** how each step is presented. Explain it in plain language before running it, at the depth this learner needs.
- **Fixed:** the order of the steps, the position of the gate, and the commands. Take every command from the config field the step names.
- Check each result before going on. On a failure, see Troubleshooting.
- Do the work with commands and file writes, not manual file-manager or editor instructions. Installing Python is the learner's to do.
## Steps
### STEP 1: Create Project and Verify Python
1. Run `verify.languageVersion`; when the command is not found, run `verify.languageVersionFallback`, and use `envManagement.createCommandFallback` in STEP 3. This only reads.
2. Compare the version printed with `language.minimumVersion`; its major version must be listed in `language.supportedMajors`.
3. If Python is missing or older than the minimum, stop. Give the learner the install guidance in the checklist's "python: command not found" item, recommending `language.fallbackVersion`. They repeat this step in a new terminal once Python is installed.
4. Ask the learner for a project name and where to put it, then create the folder, or enter it when it exists. Every later command runs from this folder. An empty folder created here stays if the learner declines at STEP 2: say so.
### STEP 2: Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** skill pattern; full contract: `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** before creating a Python virtualenv and running `pip install flask` in the user's project directory.
- **What is asked:** acceptance of responsibility for this skill's changes to the Python environment, the project directory, installed packages, and the virtualenv folder.
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See `responsibility-gate` for allowed additional options.
### STEP 3: Create Virtual Environment
Run `envManagement.createCommand`. It takes 10 to 30 seconds and creates the virtual environment folder inside the project.
A virtual environment is a copy of Python for this project alone: packages install into it, not the system Python, so projects can use different versions of a package and this one can be rebuilt on another machine.
### STEP 4: Activate Virtual Environment
Choose the activation command from `envManagement.activateCommands` by the platform and the shell the commands run in:
| Platform and shell | Field |
|---|---|
| Windows, PowerShell | `windowsPowerShell` |
| Windows, Command Prompt | `windowsCmd` |
| macOS | `macos` |
| Linux | `linux` |
Activation points the shell at the virtual environment's Python; success: the prompt starts with `envManagement.promptIndicator`.
Activation lasts only for the shell it ran in. Where each command runs in a new shell, as with Claude Code's Bash tool, run the activation command and the command that follows it in the same invocation, in STEP 5 and STEP 7.
Never run `envManagement.executionPolicyFix` without the learner's explicit confirmation: it changes a PowerShell setting for their user account that persists after this project, outside what the gate in STEP 2 covered. The checklist's "ExecutionPolicy error" item gives the alternative that changes nothing.
### STEP 5: Install Flask
1. Run `verify.pipLocation`. The path it prints must be inside the project's virtual environment folder. If it is not, activation did not take effect: go back to STEP 4 and do not install, because Flask would go into the system Python.
2. Run `starterPackages.installCommand` with `{package}` replaced by each entry of `starterPackages.primary`.
This downloads Flask from PyPI into the virtual environment, plus its dependencies (`starterPackages._autoInstalled`). It takes 30 to 60 seconds, ending with a "Successfully installed" line.
### STEP 6: Create app.py
Write `app.py` in the project root, beside the virtual environment folder and never inside it, containing:
```python
from flask import Flask

app = Flask(__name__)
```
The first route goes here next.
### STEP 7: Verify Installation
Run `verify.languageVersion`, `verify.listPackages` and `verify.importTest`.
- The Python version is at least `language.minimumVersion`.
- The package list includes each entry of `starterPackages.primary` and of `starterPackages._autoInstalled`.
- The import test prints the installed Flask version.
### STEP 8: Report
Summarise the verification results to the learner: what was installed and where the project is, or which step failed with the exact error message.
## What Happens Next
Add a "Hello World" route to `app.py`, start Flask's development server and open the page in a browser. Each new terminal needs the virtual environment activated again.
## Troubleshooting
See [resources/verification-checklist.md](resources/verification-checklist.md).
## Resources
- `resources/flask-setup.config.json`: volatile knobs, re-read at every invocation
- `resources/flask-setup.config.schema.json`: config JSON Schema
- `resources/verification-checklist.md`: verification checks and setup problems with solutions
