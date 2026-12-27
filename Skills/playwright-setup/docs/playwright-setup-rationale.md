# playwright-setup Rationale

Preserved prose from the original SKILL.md. SKILL.md now references `resources/playwright-setup.config.json` for volatile values.

## The three-step install

`npm install` alone is not enough — Playwright needs three steps:

1. Install the package (`install.installPackageCommand`)
2. Download browser binaries (~500 MB, `install.installBrowsersCommand`)
3. (Linux only) Install system libraries (`install.installSystemDepsCommand`)

The single most common Playwright support question is "Executable doesn't exist" — almost always missing step 2. The config keeps each step as an independently named template so the skill can reference them by purpose, not by command.

## `--with-deps` for CI

`install.installWithDepsCommand` (`npx playwright install --with-deps`) collapses steps 2 and 3 in one shot. Documented separately because CI almost always wants the combined form, while local dev usually does not (sudo prompt).

## Browser cache locations

Recorded per platform (`browserCacheLocations`) so the skill can answer "where are my browsers installed?" without guessing. These paths are stable but version-controlled per platform.

## CI action versions

`actions/checkout`, `actions/setup-node` and `actions/upload-artifact` are pinned in the config under `ci.githubActions`. The pins follow the workflow in Playwright's CI guide (https://playwright.dev/docs/ci-intro) rather than each action's latest major; bump them via JSON edit when that guide moves — same pattern as Vercel's `amondnet/vercel-action` pin. The workflow templates in `resources/ci-patterns.md` repeat the pins and change in the same edit.

## Docker image tag

`ci.dockerImage` is the image name; `ci.dockerImageTagTemplate` and `ci.dockerImageDistro` build its tag. No version is pinned in the config or the templates, because the tag must equal the project's installed Playwright version: an image for another version holds browser builds that version cannot find.

## Node minimum

Playwright's system requirements (https://playwright.dev/docs/intro) list Node 22.x, 24.x or 26.x, so the floor is 22. Recorded as `prerequisites.nodeMinimumMajor`, which is informational: nothing in the repo reads it except the skill's own config and schema, and no `install-node` integration exists. CI examples use Node 24, a major Playwright lists.

## Wizard prose removal

The original SKILL.md was largely reference material with embedded commands; very little wizard-style UI prose. The CI job examples are scriptable artifacts, not navigation paths; since 3.0.0 they live only in `resources/ci-patterns.md`, and SKILL.md names commands by config field.
