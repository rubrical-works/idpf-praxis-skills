# Common Playwright Errors and Solutions
**Version:** v0.34.0
Install, launch and CI-environment errors. Commands are named by their field in `playwright-setup.config.json`, read at SKILL.md Step 0.
## Installation Errors
### "Executable doesn't exist"
```
Error: Executable doesn't exist at /home/user/.cache/ms-playwright/chromium-1234/chrome-linux/chrome
```
**Cause:** The browsers were not downloaded after the package was installed, or the installed package was upgraded and now expects newer browser builds.
**Fix:** `install.installBrowsersCommand`, or `install.installSpecificBrowserCommand` for the one browser named in the path.
### "Host system is missing dependencies"
```
Host system is missing dependencies to run browsers.
Missing libraries: libatk-1.0.so.0, libatk-bridge-2.0.so.0, ...
```
**Cause:** Linux is missing shared libraries the browsers need.
**Fix:** `install.installSystemDepsCommand` (needs sudo), or `install.installWithDepsCommand` to download the browsers in the same run.
**In CI:** run the job in `ci.dockerImage`, which ships the libraries. See "Failed to launch browser" in Docker for the tag.
### "Cannot find module '@playwright/test'"
**Cause:** The package is not installed in this project, or the command ran outside the project root.
**Fix:** `install.installPackageCommand`, then confirm with `verify.packageCheckCommand`.
### "Browser closed unexpectedly"
```
browserType.launch: Browser closed unexpectedly
```
**Cause:** A corrupted or partial browser download.
**Fix — an ordered escalation; stop at the first step that works:**
1. Run `install.forceReinstallCommand`, then repeat the launch check.
2. Only if step 1 did not fix it, delete the browser cache and reinstall:
   1. Resolve the cache directory: the value of `PLAYWRIGHT_BROWSERS_PATH` when it is set, otherwise `browserCacheLocations` for the detected platform.
   2. Tell the user the directory, and that deleting it removes the browsers of every Playwright version and every project on the machine. Ask for confirmation; without it, stop here.
   3. Delete that directory.
   4. Run `install.installBrowsersCommand`, then repeat the launch check.
On Linux, a browser that still closes at launch after a clean reinstall usually lacks system libraries: run `install.installSystemDepsCommand`.
## Launch Errors
### "browserType.launch: Timeout exceeded"
```
browserType.launch: Timeout 30000ms exceeded.
```
**Cause:** The browser took too long to start, usually on an overloaded CI runner, or a headed launch with no display server.
**Fix:**
1. Confirm the launch is headless. A headed launch on Linux needs a display server (`xvfb-run`).
2. Check the runner's CPU and memory; lower the `workers` count in the Playwright config when the runner is saturated.
3. Raise the launch `timeout` only after 1 and 2.
## CI-Environment Errors
### Tests Pass Locally, Fail in CI
Compare the two environments before changing a test:
| Difference | Fix |
|------------|-----|
| Playwright or browser version | Install from the lockfile; in a container, use the image tag that matches the installed Playwright version |
| Operating system | Run locally in the CI image (see Docker Compose in ci-patterns.md) |
| Environment variables | Check the CI job's variables and secrets |
| Viewport | Set `viewport` explicitly in the Playwright config |
Then read the HTML report and trace the CI run uploaded.
### "Failed to launch browser" in Docker
```
Failed to launch chromium because executable doesn't exist
```
**Cause:** The image has no browsers, or its browsers belong to a different Playwright version than the project's.
**Fix:** Use `ci.dockerImage` with the tag from `ci.dockerImageTagTemplate`. The version in the tag must equal the project's installed Playwright version:
```dockerfile
FROM mcr.microsoft.com/playwright:v<playwright-version>-noble

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

CMD ["npx", "playwright", "test"]
```
### Browser Crashes in Docker
**Cause:** Without host IPC, Chromium can run out of memory in a container and crash.
**Fix:** Pass `--ipc=host` to `docker run` (Playwright's recommendation for Chromium). Where the container's run options cannot be changed, launch Chromium with `--disable-dev-shm-usage`:
```javascript
// playwright.config.js
export default {
  use: {
    launchOptions: {
      args: ['--disable-dev-shm-usage']
    }
  }
};
```
### "net::ERR_CONNECTION_REFUSED"
```
page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/
```
**Cause:** Nothing started the application server in CI.
**Fix:** Let Playwright start it and wait for it:
```javascript
// playwright.config.js
export default {
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
};
```
