---
name: i18n-setup
description: Scaffold internationalization infrastructure including i18n library config, string extraction tooling, locale file scaffolding, and translation workflow setup. Use when a project needs i18n set up or extended, such as adding i18next or FormatJS, locale files, string extraction or a Crowdin or Lokalise sync.
version: "2.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-25"
license: Complete terms in LICENSE.txt
category: platform
type: invokable
relevantTechStack: [i18n, i18next, react-intl, formatjs, localization]
copyright: "Rubrical Works (c) 2026"
---
# Internationalization (i18n) Setup
Scaffolds i18n for a web or mobile project per the Workflow, using config values.
**Companion Domain:** Domains/i18n — provides evaluative review criteria
## Step 0 — Re-read Config (MANDATORY)
Read `resources/i18n-setup.config.json` from disk at the start of every invocation and validate it against `resources/i18n-setup.config.schema.json`: every key the schema lists under `required`, at each level, must be present with the type the schema declares. If the file cannot be read or fails that check, report the error and stop; nothing in the Workflow runs.
The config is the source of truth for libraries, install commands, locale paths, detection order, extraction tools and translation platforms. SKILL.md must not duplicate values from the config: each step below names a config key, and the value used is the value of that key.
## When to Use This Skill
No i18n yet, or missing locale files, string extraction or a translation platform. To review existing i18n, use the companion domain's criteria instead.
## Workflow
1. **Detect.** Read the project's package manifest and source tree. Report the framework in use, any i18n library already installed (a key of `supportedLibraries`, or another library), and any locale directory that already exists, at `localeStructure.rootDir` or elsewhere.
2. **Choose.** Select one entry of `supportedLibraries`: the installed one when there is one, otherwise ask the user, offering the entries that fit the project's framework. Read the entry's `requirements` and `_note`; when the project does not meet a requirement, report it and stop. Ask which optional parts are wanted: string extraction (step 7) and one platform from `translationPlatforms.supported` (step 8). Ask which locales to scaffold and which one is the default.
3. **Responsibility Acknowledgement Gate.** Runs here, after the choices and before step 4, the first step that changes the project.
   - Implements the pattern of the `responsibility-gate` skill; `Skills/responsibility-gate/SKILL.md` holds the full contract and the additional options it allows.
   - **What is asked:** acceptance of responsibility for the changes chosen in step 2: installing the selected library into the project's `package.json`/`node_modules`, a new i18n initialization source file, new locale files under the locale directory, and the extraction script and platform config when chosen.
   - Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`).
   - **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
   - **Persistence:** per-invocation; re-fires on every invocation that proposes an execution path, never persisted across runs.
4. **Install.** Run the selected entry's `installCommand`, and its `reactBindingInstall` when the project uses React and the entry has one. Skip a package the manifest already lists.
5. **Write the init file.** Create the entry's `configEntryPoint` in the project's source directory, in the project's language, setting the default locale as the fallback, the detection order from `languageDetection.defaultOrder` and the namespaces from `localeStructure.defaultNamespaces`. If a file of that name exists, show the change and ask before editing it; never overwrite it.
6. **Scaffold locale files.** For each locale chosen in step 2, create one file per entry of `localeStructure.defaultNamespaces` at `localeStructure.namespaceFilePattern`, in `localeStructure.defaultFormat` unless the user picks another of `translationFileFormats`. The default locale's files get placeholder keys; the others get the same keys with empty values. An existing file is left as it is and reported.
7. **Extraction (optional).** Add the tool that matches the selected library, as a package script:
   - i18next: install with `extraction.i18nextCliInstall` and run `extraction.i18nextCliExtractCommand`. A project that already uses the tool `extraction.i18nextScannerInstall` installs keeps it.
   - react-intl or FormatJS: install with `supportedLibraries.formatjs.extractCliInstall` and build the script from `extraction.formatjsExtractCommandTemplate`, replacing `{sourceGlob}` with a glob over the project's real source directory and file extensions, and `{outFile}` with the default locale's message file under `localeStructure.rootDir`.
8. **Translation platform (optional).** Write the chosen platform's `configFile` at the project root, mapping the default locale's files to `localeStructure.namespaceFilePattern`; if the file exists, ask before editing it.
   - Crowdin: add a CI workflow that uses `translationPlatforms.crowdin.ciActionUses`.
   - Lokalise: never run `translationPlatforms.lokalise.cliInstall`. It pipes a remote script to a shell and installs a system binary, which the gate in step 3 does not cover. Show the command and leave it to the user to run.
9. **Report** the files created, the files left untouched, and the commands left for the user to run.
## Resources
- `resources/i18n-setup.config.json`, `resources/i18n-setup.config.schema.json` — config and its schema (Step 0)
- `docs/i18n-setup-rationale.md` — why the config holds these values; for maintainers, not read during a run
## Related Skills
- `seo-optimization` — for hreflang tags and locale-specific URLs
- `error-handling-patterns` — for localized error messages
