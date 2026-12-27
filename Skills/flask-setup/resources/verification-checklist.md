# Flask Setup Verification Checklist
**Version:** v0.33.0
The commands are in `resources/flask-setup.config.json`; this file names its fields. Run every check from the project folder with the virtual environment active: the command from `envManagement.activateCommands` for this platform and shell, as SKILL.md STEP 4 describes.
## Checks
| # | Run | Passes when | If it fails |
|---|-----|-------------|-------------|
| 1 | `which python` (macOS, Linux) or `where python` (Windows) | The first path is inside the project's virtual environment folder | Virtual environment not active |
| 2 | `verify.languageVersion` | The version is at least `language.minimumVersion` | Python older than the minimum |
| 3 | `verify.pipLocation` | The path is inside the project's virtual environment folder | Virtual environment not active |
| 4 | `verify.listPackages` | Flask and the packages in `starterPackages._autoInstalled` are listed | No module named 'flask' |
| 5 | `verify.importTest` | The installed Flask version is printed | No module named 'flask' |
| 6 | List the project folder | `app.py` is in the project root | Files in the wrong location |
## Problems and Solutions
### "python: command not found"
Python is not installed, or not on PATH.
1. Try `verify.languageVersionFallback`: on macOS and Linux the command is often `python3`.
2. Otherwise the learner installs Python, `language.fallbackVersion` recommended:
   - **Windows:** the Python install manager, from the Microsoft Store or python.org/downloads. It provides the `python` and `py` commands; the first time it installs a runtime it is likely to offer to add a directory to PATH, which the learner accepts.
   - **macOS, Linux:** python.org/downloads or the system package manager.
3. Open a new terminal and repeat SKILL.md STEP 1.
Legacy note: the older Windows full installer, deprecated since Python 3.14 and not produced for Python 3.16 or later, has an "Add Python to PATH" checkbox instead. Tick it when that installer is the one in use.
### Python older than the minimum
Install a newer Python as above, then delete the virtual environment folder and create it again with `envManagement.createCommand`: a virtual environment keeps the Python it was created with.
### Virtual environment not active
Signs: the prompt does not start with `envManagement.promptIndicator`; check 1 or 3 prints a path outside the project; "pip: command not found"; a permission error during the install.
1. Be in the project folder, then run the activation command for this platform and shell.
2. Activation lasts for one shell. Where each command runs in a new shell, run the activation command and the command that follows it in the same invocation.
3. Still failing: create the environment again with `envManagement.createCommand`.
### "ExecutionPolicy" error (Windows PowerShell)
PowerShell is refusing to run the activation script.
- **Changes nothing:** activate from Command Prompt with `envManagement.activateCommands.windowsCmd`.
- **Changes a setting:** `envManagement.executionPolicyFix`, and only after the learner explicitly confirms. Tell them first that it changes PowerShell's script policy for their user account and that the change persists after this project. It needs no elevated rights.
### "ModuleNotFoundError: No module named 'flask'"
Flask is not installed in the Python that ran. Activate the virtual environment, run `starterPackages.installCommand` for each entry of `starterPackages.primary`, then repeat check 4.
### Files in the wrong location
```
my-project/
├── venv/       ← virtual environment folder
└── app.py      ← code files: beside venv, never inside it
```
Move `app.py` to the project root.
### Still failing
Show the learner the exact error message with the output of `verify.languageVersion`, `verify.pipLocation` and `verify.listPackages`.
