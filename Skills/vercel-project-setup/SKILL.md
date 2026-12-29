---
name: vercel-project-setup
description: Configures Vercel deployments for preview, staging, and production with GitHub Actions. Use when linking a project to Vercel, writing a Vercel deploy workflow, setting up a staging environment, or checking, debugging, or rolling back a Vercel deployment.
type: invokable
version: "2.1.2"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-28"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [vercel, next, react, node, deployment]
copyright: "Rubrical Works (c) 2026"
---
# Skill: vercel-project-setup
**Purpose:** Guide developers through setting up Vercel deployments with GitHub Actions integration
**Related Skills:** `ci-cd-pipeline-design` — broader CI/CD pipeline architecture
## Step 0 — Re-read Config (MANDATORY)
Read `resources/vercel-project-setup.config.json` and validate against `resources/vercel-project-setup.config.schema.json` every invocation. Config is source of truth for CLI commands, `vercel` subcommand templates, CI auth action, workflow action pins, third-party action `uses:` and its three inputs, repository secrets and variables. Never duplicate config values here.
## Step 1 — Responsibility Acknowledgement Gate
Run no install, login or link command until the user accepts. Implements pattern in **`responsibility-gate`** skill. See `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** before running `cli.installCommand`, `cli.loginCommand`, or `cli.linkCommand`/`cli.createCommand` to install the Vercel CLI and link/create a Vercel project.
- **What is asked:** acceptance of responsibility for change to global npm environment, local `.vercel/` directory, and Vercel account/project binding.
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation; re-fires every invocation; never persisted.
Use `AskUserQuestion` with two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See `responsibility-gate` for allowed additional options.
## Step 2 — Link the Project
Prerequisites: GitHub repository with push access, Vercel account. Hobby covers preview and production deployments; custom environments and rollback past the previous production deployment need Pro.
Run in order; start a step only after the previous check passes; on a failed check, stop and report output.
1. **Gate** — Step 1. Check: user chose `"I accept responsibility — proceed"`.
2. **Install** — run `cli.installCommand` only when the CLI is missing or older than the version that command names, and keep a newer one. Check: `cli.versionCommand` prints a version.
3. **Log in** — run `cli.loginCommand`. Check: `cli.whoamiCommand` prints the expected account.
4. **Link or create** — `cli.linkCommand` for an existing Vercel project, `cli.createCommand` for a new one. Check: command exits 0 and names the project.
5. **Confirm `.vercel/project.json`** — Check: holds `orgId` and `projectId`, and `.vercel/` is git-ignored. A project linked through its Git repository is saved in `.vercel/repo.json` at the repository root instead.
6. **Set CI credentials** — for each config `secrets.required` entry, run `gh variable set <NAME>` when `store` is `variable` and `gh secret set <NAME>` when `secret`; skip an entry whose `when` does not apply (Step 3). Check: `gh variable list` and `gh secret list` show each name.
Per-environment application variables: `resources/env-setup.md`.
## Step 3 — CI Authentication
**Preferred: OIDC.** Create a Vercel CLI OIDC policy with `ciAuth.policyCommand` allowing this repository and the commands the workflow runs (deploy, env pull). Give the job `id-token: write` (`ciAuth.jobPermission`) and run `ciAuth.oidcAction` after the step that installs the CLI and before any step that runs `vercel`, with its `ciAuth.teamInput` input set to the team id (`team_…`, not the slug). It exchanges the job's OIDC token for a short-lived Vercel token, exporting `VERCEL_TOKEN` and `VERCEL_ORG_ID` to every later step — nothing to store or rotate, and the install must not come after it.
Store `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as repository variables (`vars.*`), not secrets: they are not sensitive.
**Fallback: a `VERCEL_TOKEN` repository secret**, only when OIDC is not set up: a token scoped to this one project, with an explicit expiration (`resources/env-setup.md`). Put it in the `env` of each step that runs `vercel`, never of a job or the workflow, so the install step runs without it (the header of `resources/deploy.yml` lists the edits).
## Step 4 — Deploy Workflow
Start from `resources/deploy.yml` (config `specFiles.deployWorkflow`); do not write the workflow from scratch. It runs Vercel's prebuilt flow: `deployCommands.pull`, `deployCommands.build`, then `deployCommands.deployPrebuilt`, adding `deployCommands.deployProductionFlag` to build and deploy in the production job. The build runs once, in Actions; without `--prebuilt` Vercel builds again. The template pins actions to release commit SHAs, the config names tags: when reconciling them, keep a SHA pin whose release is under the config's tag.
To use the third-party action instead of the three CLI steps, use the action from `githubAction.uses` and fill its inputs from `githubAction.*`: token, org id and project id in every job; keep the install step and set `vercel-version` to the version it installs, or the action downloads a CLI while it holds the token. The file's header shows the step. It receives the Vercel token: before using it, pin it to a commit SHA too, with its release in a trailing comment.
### CLI Version Pin
Keep the Vercel CLI at an exact version, never `latest`, a range or no version. The workflow installs it from npm and then gives it the deploy token, so an unpinned install runs whatever npm serves that day with that token. `cli.installCommand`, the install step of each job and, with the third-party action, `vercel-version` carry the same version.
To update it, get the current release with `npm view vercel version`, read its release notes, then change every install step and `vercel-version` in the workflow together. When changing this skill, change `cli.installCommand` with them. A workflow or machine already on a newer exact version keeps it; do not move it back to the config's.
## Custom Configuration
### vercel.json
Add `vercel.json` only for what framework detection misses, starting from `resources/vercel.json`. Derive `buildCommand`, `outputDirectory` and `framework` from the project (`package.json` scripts, build output); never copy them from the reference.
- **Routing**: use `rewrites`, `redirects`, `headers`, `cleanUrls` and `trailingSlash`. Use `routes` only for what those cannot express: combining `routes` with them makes `src` matching case-sensitive.
- **Functions**: set `runtime` and `maxDuration` under `functions`. With Fluid compute, the default for new projects, memory is a dashboard setting, not a `vercel.json` key.
- **Scheduled work**: `crons` is a legacy feature that Vercel will migrate to Schedules; put new scheduled work in Vercel Schedules.
## Deployment Strategies
### Preview per PR
Every pull request gets its own deployment at a URL shaped like config `previewUrlPattern`; the workflow comments it on the PR.
### Staging Environment
**Choose:** a custom environment on Pro or Enterprise; on Hobby, a preview branch for separate staging credentials, or a staged production deployment to check a build against production configuration.
- **Custom environment** (Pro and Enterprise only): create `staging` in the project's Environments settings with branch tracking, a domain and its own variables; deploy from the CLI with `deployCommands.deployStaging`.
- **Preview branch** (all plans, including Hobby): a `staging` branch, a domain assigned to Preview for that branch, and branch-specific Preview variables.
- **Staged production deployment** (all plans): turn off auto-assignment of custom production domains, check the deployment at its generated URL, then `deployCommands.promote`. Uses production variables and data.
### Production with Approval
Use GitHub environment protection rules for production deployments:
```yaml
jobs:
  deploy:
    environment: production  # Requires approval in GitHub settings
```
### Instant Rollback
Use `deployCommands.list` to enumerate deployments, then `deployCommands.rollback` (substitute `{deploymentUrl}`). On Hobby, a rollback can target only the previous production deployment; rolling back further needs Pro. A rollback stops new production deployments taking production domains; undo with `deployCommands.promote`, which restores auto-assignment.
## Monitoring and Debugging
### Deployment Logs
Use `deployCommands.buildLogs` (substitute `{deploymentUrl}`) for build logs, or `deployCommands.inspect` for deployment metadata.
### Runtime Logs
Use `deployCommands.logs` (substitute `{deploymentUrl}`). Returns matching runtime log entries and does not stream; run again to see newer entries. Dashboard Functions tab also works; ask the user what they see, never describe navigation.
### Health Checks
New projects start with Standard Protection: every deployment URL except production domains requires Vercel login, so unauthenticated requests fail. Check a deployment one of three ways:
- send the `x-vercel-protection-bypass` header with the project's Protection Bypass for Automation secret, stored as the `VERCEL_AUTOMATION_BYPASS_SECRET` repository secret (Health Check step in `resources/deploy.yml`);
- `deployCommands.curl`, which adds a bypass token to the request;
- the production domain, which stays public.
## Common Pitfalls and Troubleshooting
- **Missing environment variables**: set for one environment (or branch) but not the one deployed; a changed value needs a new deployment
- **404 on client-side routes**: add the SPA rewrite from `resources/vercel.json`
- **API routes not working**: functions belong in `/api` by default
- **Large deployment size**: exclude files with `.vercelignore`
- **Token expired** (token fallback only): create a new project-scoped token with an expiration and replace the secret, or move to OIDC (Step 3)
## Resources
| File | Purpose |
|------|---------|
| `resources/vercel-project-setup.config.json` | Volatile knobs, listed in Step 0. Re-read every invocation. |
| `resources/vercel-project-setup.config.schema.json` | JSON Schema validating the config. |
| `resources/vercel.json` | Reference Vercel project configuration. |
| `resources/deploy.yml` | GitHub Actions workflow for preview and production deployments. |
| `resources/env-setup.md` | Environment variable setup guide. |
