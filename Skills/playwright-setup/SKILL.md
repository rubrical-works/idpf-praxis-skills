---
name: playwright-setup
description: Installs and verifies Playwright and its browsers, fixes installation and browser-launch errors, and configures Playwright for CI. Use when setting up Playwright in a project, when its browsers fail to install or launch, or when its tests fail to start in CI.
type: invokable
version: "3.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-25"
license: Complete terms in LICENSE.txt
category: testing
relevantTechStack: [playwright, e2e, browser-testing, typescript]
copyright: "Rubrical Works (c) 2026"
---
# Playwright Setup
## Step 0 — Re-read Config (MANDATORY)
Read `resources/playwright-setup.config.json` from disk and validate against `resources/playwright-setup.config.schema.json` every invocation. The config is the source of truth for the package name, install/verify command templates, browser list, per-platform browser cache locations, CI Docker image and tag template, and GitHub Action pins. SKILL.md must not duplicate config values: every command below is named by its config field, and the command run is that field's value.
## Prerequisites
- Node.js major `prerequisites.nodeMinimumMajor` or later (from config)
- npm
- Linux: system libraries (procedure step 5), or a container running `ci.dockerImage`
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** pattern. See `Skills/responsibility-gate/SKILL.md` for the full contract.
- **When this fires:** before running any `install.*` command from the config (procedure steps 3–5), which install Playwright and its browser binaries.
- **What is asked:** acceptance of responsibility for changes to the project's `package.json`/`node_modules`, the ~500MB of downloaded browser binaries, and (on Linux) system-level library packages installed via sudo.
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`); `responsibility-gate` lists allowed additional options.
## Setup Procedure
Run in order. The package alone is not a complete setup: without step 4 every launch fails with "Executable doesn't exist".
1. **Detect the environment.** Record the OS (Windows, macOS or Linux), whether this is CI (`CI` variable set), and the Node.js major from `node --version`. A major below `prerequisites.nodeMinimumMajor` → stop and report it; install nothing.
2. **Gate.** Run the Responsibility Acknowledgement Gate above. On decline, stop.
3. **Install the package.** Run `install.installPackageCommand`, substituting `{package}` with `install.package`. Pass: `verify.packageCheckCommand` prints the package with a version.
4. **Download the browsers.** For every browser in `browsers`, run `install.installBrowsersCommand`. For a subset the user asked for, run `install.installSpecificBrowserCommand` once per browser, substituting `{browser}`. On Linux in CI, or when running as root, run `install.installWithDepsCommand` instead: it also does step 5.
5. **Install system libraries (Linux only, unless step 4 ran `install.installWithDepsCommand`).** `install.installSystemDepsCommand` needs sudo. When the shell cannot supply a sudo password, do not retry: give the user the command to run, wait for their confirmation, then continue. Windows and macOS skip this step.
6. **Verify.** Run every check under Verification.
**On a failed step:** stop, report the command and output, and look the message up under Install Errors. Run no later step until it passes.
## Verification
From the project root, in order. Verified only when checks 1–3 pass.
1. **Package:** `verify.packageCheckCommand`. Pass: the package is listed with a version. Fail: `(empty)` or a non-zero exit → procedure step 3.
2. **Browser binaries:** `verify.listInstalledBrowsersCommand`. Pass: the listing for this project's Playwright version includes every requested browser. Fail: a requested browser is absent → procedure step 4.
3. **Browser launch:** run the script below, passing the requested browsers as arguments (all of `browsers` by default). It writes no file to the project. Pass: every line ends `OK` and the exit code is 0. Fail: a `FAILED` line → look its message up under Install Errors.
   ```bash
   node -e "
   const pw = require('@playwright/test');
   (async () => {
     let failed = false;
     for (const name of process.argv.slice(1)) {
       try {
         const browser = await pw[name].launch();
         await browser.close();
         console.log(name + ': OK');
       } catch (error) {
         failed = true;
         console.log(name + ': FAILED - ' + error.message.split('\n')[0]);
       }
     }
     process.exit(failed ? 1 : 0);
   })();
   " chromium firefox webkit
   ```
4. **Test discovery (only when the project already has tests):** `verify.listTestsCommand`. Pass: the tests are listed. "No tests found" in a project without tests is not an install failure.
## Install Errors
| Error Message | Cause | Fix (config field) |
|---------------|-------|--------------------|
| "Executable doesn't exist at ..." | Browsers not downloaded | `install.installBrowsersCommand` |
| "Host system is missing dependencies" | Linux system libraries missing | `install.installSystemDepsCommand` |
| "browserType.launch: Browser closed unexpectedly" | Corrupted browser download | `install.forceReinstallCommand` |
| "Cannot find module '@playwright/test'" | Package not installed | `install.installPackageCommand` |
Full messages, escalation, CI errors: [common-errors.md](resources/common-errors.md).
**Symptoms with several possible causes** — tests that hang, fail at random, pass locally and fail in CI (or the reverse), report "Target page, context or browser has been closed", or produce blank screenshots — are not fixed from a table. Diagnose first: read the HTML report and trace of the failing test; compare Playwright version, browser builds, OS and environment variables between the passing and failing environments; then choose the fix the evidence points to. Do not force-reinstall browsers or add waits before that. For a screenshot taken too early, wait on a web-first assertion for the content, not on network idle.
## CI Configuration
- **Bare runners** (GitHub Actions, Azure Pipelines, a Jenkins agent): install with `install.installWithDepsCommand`.
- **Containers** (GitLab CI, CircleCI, Jenkins with Docker): use `ci.dockerImage` with a tag built from `ci.dockerImageTagTemplate`. The tag must match the project's installed Playwright version, or the image's browsers are not found.
- **GitHub Actions pins** come from `ci.githubActions`. Upload `playwright-report/` with `if:` set to `ci.githubActions.reportUploadCondition`, so the report survives a failed run.
- **Headless:** CI runs headless (the default). A headed run on Linux needs a display server (`xvfb-run`).
- **Fewer browsers:** install only the browsers the tests use (`install.installSpecificBrowserCommand`).
- **No browser cache:** do not cache browser binaries; Playwright does not recommend it (restoring takes about as long as downloading).
Workflow templates: [ci-patterns.md](resources/ci-patterns.md) (GitHub Actions, GitLab CI, Jenkins, CircleCI, Azure Pipelines, Docker Compose).
## Platform Notes
- **Browser location:** `browserCacheLocations` for the detected platform. The `PLAYWRIGHT_BROWSERS_PATH` environment variable overrides it.
- **Windows:** no system dependencies. Git Bash may have issues with interactive prompts.
- **macOS:** no system dependencies. Apple Silicon uses native arm64 browser builds.
- **Linux:** system dependencies are required (procedure step 5).
## Related Skills
- **electron-development** - For Playwright with Electron apps (includes fuse configuration, packaged app testing)
