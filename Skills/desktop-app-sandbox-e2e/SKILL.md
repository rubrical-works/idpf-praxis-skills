---
name: desktop-app-sandbox-e2e
description: "Describes a five-part architecture for end-to-end testing a desktop app against its real packaged binary: a test-mode data directory, a launch helper, fixture factories, PATH-shim fakes for external CLIs, and user-perspective test rules with lint enforcement. Use when setting up or reviewing E2E tests for an Electron or similar desktop app, especially one that keeps local state or shells out to command-line tools."
type: reference
disable-model-invocation: true
version: "1.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: testing
relevantTechStack: [electron, playwright, e2e, desktop, eslint]
copyright: "Rubrical Works (c) 2026"
---
# Desktop App Sandbox E2E
## When to Use This Skill
- Setting up E2E tests for a desktop app that keeps state on disk (config, a registry of projects, caches)
- The app shells out to command-line tools (`git`, `gh`, a cloud CLI) and the tests must not need them installed or online
- E2E tests pass alone and fail together, because they share one user-data directory
- Reviewing an E2E suite that imports from `src/`, waits on fixed timeouts or selects by CSS
| Part | What it gives | Where it lives |
|---|---|---|
| 1. Sandbox boundary | The app reads and writes under a directory the test chose | Production code (main process) |
| 2. Launch helper | One call that makes the directory, launches the app and cleans up | `tests/e2e/fixtures/` |
| 3. Fixture factories | Named scenarios written as real files | `tests/e2e/fixtures/factories/` |
| 4. PATH-shim CLI fakes | Canned answers for the CLIs the app runs | `tests/e2e/fixtures/factories/` |
| 5. Authoring rules | Tests that survive a refactor | Lint config and review |
Snippets use Electron and Playwright: shapes to adapt, not files to copy. Nothing here is a mock: every artifact is a real file in a real directory, read by the app's production code. The test boundary is the data directory, not a function call.
## Part 1: Sandbox Boundary
**Principle:** the app accepts a test-mode flag and a data directory on its command line, and resolves every path it persists to from that directory.
```typescript
// main process, before anything reads config
import { app } from 'electron';

const DATA_DIR_SWITCH = '--test-data-dir=';
const dataDirArg = process.argv.find((arg) => arg.startsWith(DATA_DIR_SWITCH));
const testDataDir = dataDirArg ? dataDirArg.slice(DATA_DIR_SWITCH.length) : '';
export const isTestMode = process.argv.includes('--test-mode') && testDataDir !== '';

if (isTestMode) {
  app.setPath('userData', testDataDir);
}
// Every other location is derived from one function, never from a constant.
export const dataRoot = () => app.getPath('userData');
```
**Read the switches from `process.argv`, not `app.commandLine`.** Electron documents `app.commandLine` as for Chromium switches only, and since Electron 36 it converts upper-case switches and arguments to lowercase; a temp directory path is mixed-case.
Production code paths run unchanged, so a passing test has exercised the real read, parse, migrate and write code.
| Choice | Guidance |
|---|---|
| Flag or environment variable? | A flag: visible in the process list, passed to one process only, not inherited by children the app spawns. An environment variable leaks into every child process |
| Re-root or mock the storage module? | Re-root. A mocked module proves the mock; a re-rooted app proves the storage code |
| Require both switches? | Yes: without `--test-mode` it could point a user's app at the wrong directory |
| Encrypted settings (the OS keychain) | Decide once what test mode does: write plaintext under the sandbox, or use a fixed test key. Keep that branch next to the encryption call; never weaken the production path to suit a test |
**When not to use it:** no persistent state, no boundary needed. State in a server needs a test server (not covered here).
**Check the boundary holds:** after one sandboxed run, nothing under the real user-data directory has a new modification time. A path built from a constant shows up there.
## Part 2: Lifecycle and Launch Helper
**Principle:** one helper owns the directory's life: create, seed the minimum, launch, and remove.
```typescript
import { _electron as electron } from 'playwright';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function launchSandbox(opts: { dataDir?: string; env?: NodeJS.ProcessEnv } = {}) {
  const owned = opts.dataDir === undefined;
  const dataDir = opts.dataDir ?? (await mkdtemp(join(tmpdir(), 'app-sandbox-')));
  if (owned) await writeFile(join(dataDir, 'config.json'), JSON.stringify({ setupCompleted: true }));

  const app = await electron.launch({
    executablePath: getExecutablePath(),
    args: ['--test-mode', `--test-data-dir=${dataDir}`],
    env: opts.env ?? process.env,
  });
  const page = await app.firstWindow();

  return {
    app, page, dataDir,
    async close({ failed = false } = {}) {
      await app.close();
      if (failed) console.log(`Sandbox kept for inspection: ${dataDir}`);
      else if (owned) await rm(dataDir, { recursive: true, force: true });
    },
  };
}
```
- **Two ways in.** No `dataDir`: the helper makes and seeds one. With `dataDir`: the caller ran factories first (part 3); the helper only launches and leaves removal to the caller.
- **One directory per test.** Sharing is the usual cause of tests that pass alone and fail together.
- **Close before removing.** On Windows a running app holds files open and removal fails.
- **Keep it on failure.** Call `close({ failed: testInfo.status !== testInfo.expectedStatus })` from the test's teardown: a failed test keeps the directory (the evidence) and prints its path.
- **`env` is a parameter** so that part 4 can pass a changed `PATH`.
Finding the packaged binary (`getExecutablePath`) and why to test it, not dev mode: `electron-development` skill.
## Part 3: Fixture Factories
**Principle:** one factory per kind of stored state; each takes the data directory and a partial description, fills in defaults and writes the real file.
```typescript
type ProjectEntry = { name: string; path: string; version: string };

export async function createTestRegistry(dataDir: string, entries: Partial<ProjectEntry>[] = []) {
  const projects = entries.map((entry, i) => {
    if (entry.path === undefined) throw new Error(`createTestRegistry: entry ${i} needs a path`);
    return { name: `project-${i + 1}`, version: '1.0.0', ...entry };
  });
  await writeFile(join(dataDir, 'registry.json'), JSON.stringify({ projects }, null, 2));
}
```
| Rule | Why |
|---|---|
| Defaults plus overrides | A test names only the fields it is about |
| Validate what has no sensible default | A descriptive seed-time error beats an app starting in an unintended state |
| One factory per domain, exported from one index file | A scenario is assembled in a few lines: registry, config, two projects |
| Write the format the app reads | A factory for an old format gives the app's migration an E2E test |
| A version in the directory name where the app expects one | Side-by-side versions allow an upgrade scenario in one test |
**The read side:** helpers such as `readRegistry(dataDir)` return what is on disk for an assertion. Add them only once several tests repeat the same read-and-parse lines.
**When not to use it:** one test with one line of setup needs no factory; start when a second test needs the same state.
## Part 4: PATH-Shim CLI Fakes
**Principle:** put a fake executable with the CLI's name first on `PATH`, so the app's own child-process call finds it.
The shim directory holds a response map, a handler (kept beside the factory) and two wrappers:
```javascript
// cli-shim.js: prints the canned answer for the arguments it was called with
const fs = require('node:fs');
const path = require('node:path');
const responses = require('./responses.json');
const command = process.argv.slice(2).join(' ');
fs.appendFileSync(path.join(__dirname, 'calls.log'), `${command}\n`);
// Exact first, then the longest prefix: a prefix entry answers a family of
// commands, and an exact entry overrides it for one.
const key = Object.keys(responses).find((k) => k === command)
  ?? Object.keys(responses).filter((k) => command.startsWith(k)).sort((a, b) => b.length - a.length)[0];
// No entry fails loudly: a silent empty answer hides a call the test did not expect.
const answer = key === undefined ? { exitCode: 127, stderr: `shim: no response for "${command}"` } : responses[key];
if (answer.stdout) process.stdout.write(answer.stdout);
if (answer.stderr) process.stderr.write(answer.stderr);
process.exit(answer.exitCode ?? 0);
```
The factory builds the directory. Follow it as written: a Unix wrapper without the executable bit is skipped on `PATH`, and the app then runs the real CLI with no error.
```typescript
import { chmod, copyFile, mkdir, writeFile } from 'node:fs/promises';
import { delimiter, join } from 'node:path';

type CliResponse = { stdout?: string; stderr?: string; exitCode?: number };

export async function createCliShim(shimDir: string, name: string, responses: Record<string, CliResponse>) {
  await mkdir(shimDir, { recursive: true });
  await writeFile(join(shimDir, 'responses.json'), JSON.stringify(responses, null, 2));
  await copyFile(join(__dirname, 'cli-shim.js'), join(shimDir, 'cli-shim.js'));
  await writeFile(join(shimDir, `${name}.cmd`), '@node "%~dp0cli-shim.js" %*\r\n');
  const unixWrapper = join(shimDir, name);
  await writeFile(unixWrapper, '#!/bin/sh\nexec node "$(dirname "$0")/cli-shim.js" "$@"\n');
  await chmod(unixWrapper, 0o755);
}

export const buildLaunchEnv = (shimDir: string) =>
  ({ ...process.env, PATH: `${shimDir}${delimiter}${process.env.PATH}` });
```
| Choice | Guidance |
|---|---|
| Both wrappers, always | The factory writes `.cmd` and shell script on every platform, so the fixture is identical everywhere |
| What was called | Handler appends each command to `calls.log` in the shim directory; read it to assert what the app ran |
| The response map | Shaped per test: one entry per command the scenario expects, nothing more |
**Windows limit.** A `.cmd` file is found only via a shell: Node's `spawn` and `execFile` without `shell: true` do not run `.cmd` or `.bat` files, so an app calling the CLI that way never reaches the shim on Windows. Check how the app spawns first; alternatives: a small compiled `.exe` shim, or a configurable CLI path pointed at the handler in test mode.
**Run the suite on each platform it claims.** A wrapper run on only one operating system is unverified on the others.
**When not to use it:** run a real CLI that is cheap, offline and deterministic (`git` against a local repository). Fake what needs a network, an account or a slow service.
## Part 5: User-Perspective Authoring Rules
| Rule | Detail |
|---|---|
| No import from `src/` | Not in a test or fixture, not even for a type: a type import ties the test to the production type's name and shape. Declare the shape again in the test code |
| Locator order | `getByRole`, then `getByLabel`, then `getByText`, then `getByTestId`, then CSS. Step down only when the tier above cannot give a unique match |
| No `waitForTimeout` | Use retrying assertions (`toBeVisible`, `toHaveText`). A fixed wait is too short on a loaded machine, too long elsewhere |
| Assert twice | What the user sees and what was persisted under the data directory; catches a UI reporting a save that never happened |
| Name the user's actions | A click sequence repeated in three tests moves to a helper named for intent (`addProjectViaUI`), not clicks |
| The one-sentence check | Describable to a non-technical product manager in one sentence with no class or channel names; else it belongs with unit tests |
### Mechanical Enforcement
Two of the rules can be made uncrossable, with ESLint's flat config:
```javascript
// eslint.config.js
export default [
  {
    files: ['tests/e2e/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['**/src/**'], message: 'E2E tests must not import from src/, types included.' }],
      }],
      'no-restricted-syntax': ['error', {
        selector: "CallExpression[callee.property.name='waitForTimeout']",
        message: 'Use an auto-retrying expect() instead of a fixed wait.',
      }],
    },
  },
];
```
TypeScript projects need the ESLint parser set up for `.ts` files. Add both rules before the first test: a suite already breaking them gets the rule switched off instead of fixed.
Locator order is left to review: flagging every CSS selector gives too many false positives.
## Adopting It in Order
1. Add the two switches and route every persisted path through one root (part 1). Check nothing is written outside it.
2. Write the launch helper and one smoke test that opens the app in an empty sandbox (part 2).
3. Add the lint rules (part 5), while there is one test to keep clean.
4. Add a factory when the second test needs the same state (part 3).
5. Add a shim when the first tested path shells out (part 4).
## Related Skills
- `playwright-setup` installs Playwright and verifies the browsers. This skill assumes it works.
- `electron-development`: Electron build, IPC, fuses, launching the packaged binary. For suites needing per-test isolation, this sandbox boundary replaces its env-var fresh-install pattern (an empty sandbox is a fresh install).
## Left Out
- Tauri and native toolkits. Parts 3 to 5 carry over; parts 1 and 2 need translating (launch and path re-rooting differ).
- A ready-made factory library: each project writes factories for its own files.
## Reference Files
- [Using this skill without the IDPF framework](resources/HOWTO.md) — read when installing into a non-IDPF project
