---
name: sinatra-setup
description: Sets up a Ruby Sinatra development environment for beginners, with Bundler setup, verification and troubleshooting. Use when starting a Sinatra web app or API, or when a beginner asks how to set up Sinatra.
type: invokable
version: "2.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-22"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [sinatra, ruby, bundler, gem]
copyright: "Rubrical Works (c) 2026"
---
# Sinatra Setup for Beginners
## Step 0 — Re-read Config (MANDATORY)
Read `resources/sinatra-setup.config.json` from disk and validate against `resources/sinatra-setup.config.schema.json` at the start of every invocation. The config is the source of truth for the Ruby version floor, per-platform Ruby install commands and URLs, Bundler commands (with user-install and local-path fallbacks), the starter Gemfile template and the verification commands. SKILL.md does not repeat those values: the steps below name the config fields.
## Instructions for ASSISTANT
Run the steps yourself, in order, because each depends on the one before:
- Explain each step in plain language before running it; the learner is a beginner.
- Check each result before going on. On a failure, see [resources/verification-checklist.md](resources/verification-checklist.md).
- Do the work with commands and file writes rather than manual file-manager instructions. The Windows Ruby installer is the learner's to run, and so is any `sudo` command, which asks for their password.
## Steps
### STEP 1: Check Ruby
Run `verify.languageVersion`. This only reads. The version must be at least `language.minimumVersion`, with a major version listed in `language.supportedMajors`. If Ruby is missing or older, STEP 3 installs it; `language.fallbackVersion` is the version to recommend.
### STEP 2: Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** skill pattern; full contract: `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** before installing Ruby, creating the project folder, running `gem install bundler` or running `bundle install`.
- **What is asked:** acceptance of responsibility for this skill's changes to the Ruby installation and gem environment, the project directory, and installed gems (Bundler, Sinatra, and dependencies).
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See `responsibility-gate` for allowed additional options.
### STEP 3: Install Ruby (only if STEP 1 failed)
- **Windows:** `platformInstall.windows` (download URL and installer guidance).
- **macOS:** `platformInstall.macos`. Never use the system Ruby that ships with macOS.
- **Linux:** `platformInstall.linux`. The distribution's Ruby can be older than the minimum; in that case use rbenv, as the checklist's "Old Ruby version" section describes.
Then open a new terminal and repeat STEP 1.
### STEP 4: Create the Project Folder
Ask the learner for a project name and where to put it, then create the folder and work inside it:
```bash
mkdir my-project
cd my-project
```
Every later command runs from this folder.
### STEP 5: Check Bundler
Bundler manages the project's gems and ships with Ruby. Run `verify.bundlerVersion`. Bundler 4 prints a bare number such as `4.1.3`; Bundler 2 printed `Bundler version 2.x.x`. Either way, Bundler is present: skip the install.
Only when the command is not found, run `envManagement.bundlerInstallCommand`. On "Permission denied", use `envManagement.bundlerInstallUserFallback`, which installs into the home directory (add the directory `gem` names to PATH), or switch to a Ruby version manager. Do not use `sudo` for gems.
### STEP 6: Write the Gemfile
Write a file named exactly `Gemfile` (no extension) in the project folder from `starterGem.gemfileTemplate`, filling in `{gemfileSource}` and `{name}`. It lists `rackup` and `puma` beside Sinatra because Sinatra 4 cannot start its server without them.
### STEP 7: Install the Gems
Run `envManagement.bundleInstallCommand`. Success ends with `Bundle complete!` and creates `Gemfile.lock`, which Bundler maintains. The gems go into Ruby's gem directory, not into the project folder.
- **"Permission denied":** run `envManagement.bundleLocalPathConfigCommand`, then `envManagement.bundleInstallCommand` again. This installs into `vendor/bundle` inside the project.
- **"Could not locate Gemfile":** the current folder is not the project folder.
- **Network errors:** see the checklist.
### STEP 8: Create app.rb
Write `app.rb` in the project folder containing `require 'sinatra'`; the first route goes here next. For reading and editing the code, suggest VS Code (free), RubyMine or Sublime Text.
### STEP 9: Verify Installation
Run `verify.languageVersion`, `verify.bundlerVersion`, `verify.listGems` and `verify.importTest`.
- The gem list includes `starterGem.name`, `starterGem.serverGems` and Sinatra's dependencies in `starterGem._autoInstalled`.
- The import test prints `Sinatra works!`. It loads `sinatra/base`, which does not start a server.
### STEP 10: Report
Tell the learner what was installed and where the project is, or which step failed with the exact error message.
## What Happens Next
1. Add a "Hello World" route to `app.rb`.
2. Start the server with `verify.runApp`. `bundle exec` uses the gem versions in `Gemfile.lock`.
3. Open http://localhost:4567 in a browser.
4. Go on to Sinatra's routing DSL, the request/response cycle, templates in `views/` and static files in `public/`.
## Resources
- `resources/sinatra-setup.config.json`: volatile knobs, re-read at every invocation
- `resources/sinatra-setup.config.schema.json`: config JSON Schema
- [resources/verification-checklist.md](resources/verification-checklist.md): verification commands, quick start test, troubleshooting
