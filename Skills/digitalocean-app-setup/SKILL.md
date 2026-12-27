---
name: digitalocean-app-setup
description: Configures preview, staging, and production deployments on DigitalOcean App Platform with doctl and GitHub Actions. Use when setting up or troubleshooting App Platform deployments, PR preview apps, or rollbacks.
type: invokable
version: "2.1.1"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-26"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [digitalocean, docker, node, python]
copyright: "Rubrical Works (c) 2026"
---
# Skill: digitalocean-app-setup
**Related Skills:** `ci-cd-pipeline-design` — for broader CI/CD pipeline architecture
## Step 0 — Re-read Config (MANDATORY)
Read `resources/digitalocean-app-setup.config.json` from disk at the start of every invocation. Validate against `resources/digitalocean-app-setup.config.schema.json`. The config is the source of truth for the `doctl` install commands, doctl subcommand templates, the rollback API call, the GitHub Action references, the required secret name, and the platform defaults. SKILL.md must not duplicate values from the config.
When a step needs a command that is not in the config (e.g., a freshly invented `doctl` subcommand), refuse and report; never invent inline. An install method the user supplies in **Installing doctl** is the user's own command, not an invented one.
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** skill pattern; full contract: `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** before running any of `cli.install.*` (DigitalOcean CLI installer per platform), `cli.auth.command` (`doctl auth init`), or `appCommands.create` (creating App Platform resources) from the config.
- **What is asked:** acceptance of responsibility for this skill's changes to system package managers, local doctl authentication state, and the DigitalOcean account (newly created App Platform resources).
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See `responsibility-gate` for allowed additional options.
## Initial Setup
### Prerequisites
- DigitalOcean account
- `doctl` CLI installed (see **Installing doctl**)
- GitHub repository connected to DigitalOcean
### Installing doctl
1. Check whether `cli.name` is already on the PATH. If it is, skip to step 4.
2. Detect the platform and run the matching `cli.install.<platform>` command from the config. Relay `cli.installNotes.<platform>` when the config has one.
3. If that command's package manager is not installed, do not refuse: tell the user which one the config expects and ask how they want to install `cli.name` instead. Run only the command they give.
4. Run `cli.auth.command` to authenticate. It prompts for an API token; `secrets.required[]` says where the token comes from and how to scope it.
### Creating an App
`appCommands.create` creates billable resources; follow in order:
1. Copy `specFiles.appSpec` into the project at `githubAction.deploy.defaultSpecLocation`. It is a template with placeholders: never pass the skill's own resource file as `{specPath}`.
2. In the project copy, replace every placeholder: the app name, the GitHub `repo` and `branch`, the build and run commands, and the database names. Remove the `databases` block when the app has no database.
3. Show the finished spec to the user and get their confirmation.
4. Run `appCommands.create` from the config, substituting `{specPath}` with the project copy's path.
5. Record the app id the command prints. Later steps substitute it for `{appId}`; `appCommands.list` finds it again.
Dashboard-based creation: ask the user what they see in the App Platform dashboard; never describe a navigation path (layout changes without notice).
## Environment Configuration
### Required Secrets
Add the secrets named in `secrets.required[].name` (config) on the GitHub repository's secrets page. Each entry gives the source (where to obtain the value) and a description (how to scope the token).
### Environment Variables
See `resources/env-setup.md` for the token's scopes, the repository variable the workflow reads, and app-level versus component-level variables.
## GitHub Integration
### Auto-Deploy on Push
DigitalOcean connects directly to GitHub and auto-deploys on push. To configure, ask the user to follow the App Platform UI's "create app from repo" flow; its navigation labels are not stable enough to script.
### PR Preview Apps
App Platform has no control-panel setting for pull-request previews. A preview is a separate app, created per pull request by the action at `githubAction.deploy.uses` with its `githubAction.deploy.previewInput` input set to `"true"`. The action derives the app name from the pull request, drops conflicting settings such as domains and alerts from the spec, and points the spec's GitHub references at the pull request's branch.
Nothing removes a preview automatically: the action at `githubAction.delete.uses`, with `githubAction.delete.fromPreviewInput` set to `"true"`, deletes it when the pull request closes. A preview inherits nothing from another app: only the env vars and databases its spec declares.
### GitHub Actions Deployment
`specFiles.deployWorkflow` deploys a preview for each pull request, deletes it when the pull request closes, and deploys production on every push to `main`. Installing it changes what a push does; follow in order:
1. Make sure the app spec is committed at `githubAction.deploy.defaultSpecLocation` (**Creating an App**, steps 1–3). The deploy action reads it from there.
2. Copy `specFiles.deployWorkflow` into the project's `.github/workflows/` directory.
3. Compare the copy with the config and replace any value that differs: the checkout action (`githubAction.checkout`), the deploy and delete actions (`githubAction.deploy.uses`, `githubAction.delete.uses`), the token input (`githubAction.tokenInput`), and the secret name (the `secrets.required` entry with `name == cli.auth.envVar`). The template pins each action to the commit SHA of a release, with that release in a trailing comment, while the config names the major tag: keep the pin when its release is under that tag.
4. Add that secret to the repository, set the repository variable the workflow's health check reads (`resources/env-setup.md`), and create the `production` environment the production job names.
5. Show the user the finished workflow and get their confirmation before committing it.
A workflow that needs `doctl` commands instead uses the action at `githubAction.uses`, with the same token input. That action gets the token and the config names it by tag, so pin it to a commit SHA, with its release in a trailing comment, before using it.
## Deployment Strategies
### Staging via Separate App
Create a second app with a staging-specific app spec, using `appCommands.create` with `{specPath}` set to your staging spec.
### Manual Deployment
Resolve `{appId}` first with `appCommands.list`, unless it was recorded when the app was created. Then use `appCommands.createDeployment` from the config.
List recent deployments: `appCommands.listDeployments`.
### Rollback
`doctl` has no rollback command. Use `appCommands.rollback` from the config, an API call, substituting `{appId}` and `{deploymentId}`. Find a target deployment id via `appCommands.listDeployments` first.
Only the `rollback.maxRecentSuccessfulDeployments` most recent successful deployments can be rolled back to. A rollback restores the app's code, configuration, and app spec; it does not change database data.
The control panel offers the same rollback from deployment history; ask the user what they see rather than describing a navigation path.
## Monitoring and Debugging
### Logs
- **Stream runtime logs:** `appCommands.logs` (substitute `{appId}`)
- **Build logs:** `appCommands.buildLogs`
### Metrics
Point the user to the app's dashboard; don't script metric retrieval.
### Health Checks
Configure a `health_check` block on the service in the app spec; `specFiles.appSpec` holds a reference block.
## Common Pitfalls and Troubleshooting
### Build Issues
- **Slow or timed-out build**: For Dockerfile builds, exclude unnecessary files with `.dockerignore`
- **Node.js version**: Set `engines.node` in `package.json`. When it is unset, the buildpack uses its default (`defaults.nodeBuildpackDefault` in the config)
### Deployment Issues
- **Port binding**: The app must listen on `$PORT`. App Platform sets it from the service's `http_port` field in the app spec, which defaults to `defaults.httpPort` (from config)
- **Static site routing**: For SPAs, configure catch-all routes in the app spec
### Preview App Issues
- **Cost awareness**: Each PR preview is a separate billable app until it is deleted. Confirm the delete job ran when a pull request closes
- **Database isolation**: A preview is built from the same spec as the main app, so a spec that attaches a production database cluster attaches it to every preview. Use a dev database in a spec that previews deploy from
## Resources
- `resources/digitalocean-app-setup.config.json`: volatile knobs, re-read at every invocation
- `resources/digitalocean-app-setup.config.schema.json`: config JSON Schema
- `resources/app-spec.yaml`: reference App Platform spec
- `resources/deploy.yml`: GitHub Actions workflow for PR previews, preview cleanup and production deployment
- `resources/env-setup.md`: environment variable setup guide
- `docs/digitalocean-app-setup-rationale.md`: original prose rationale
