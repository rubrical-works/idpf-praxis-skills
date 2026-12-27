---
name: render-project-setup
description: Configure automated preview, staging, and production deployments with Render. Use when setting up, changing or troubleshooting Render deployments for a GitHub repository.
type: invokable
version: "2.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-26"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [render, docker, node, python, deployment]
copyright: "Rubrical Works (c) 2026"
---
# Skill: render-project-setup
**Related Skills:** `ci-cd-pipeline-design` — for broader CI/CD pipeline architecture
## Step 0 — Re-read Config (MANDATORY)
Read `resources/render-project-setup.config.json` from disk at the start of every invocation and validate it against `resources/render-project-setup.config.schema.json`: it parses as JSON and every schema-`required` key is present with the declared type (use the `json-validator` skill where installed). If the config is missing, unparseable or invalid, stop, report the error and change nothing.
The config is the source of truth for: CLI name and per-platform install commands, deploy-trigger API endpoint and curl template, required secret and variable names, default HTTP port, free-tier and build limits, preview URL pattern. SKILL.md does not repeat those values; steps name the config fields.
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** skill pattern; full contract: `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** as step 1 of the Setup Workflow, before running a `cli.installCommands` entry, creating or connecting a Render service, or adding a file to the project.
- **What is asked:** acceptance of responsibility for this skill's changes to this machine (the Render CLI, when the user wants it), the Render account (new services, GitHub integration), the GitHub repository's secrets and variables, and the project's `render.yaml` and workflow file.
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See `responsibility-gate` for allowed additional options.
## Setup Workflow
Run the steps in order (each depends on the last). Render and GitHub dashboard steps cannot be scripted and layouts are unstable, so never describe a navigation path. State the required outcome, ask what they see, wait for confirmation.
1. **Gate.** Pass the Responsibility Acknowledgement Gate above.
2. **Connect GitHub.** Outcome: user signed in to Render with GitHub, Render has repository access, a Web Service points at the target repository and branch. Check: the user confirms the service exists and gives its service ID.
3. **Blueprint.** Copy `resources/render.yaml` (`specFiles.blueprint`) to the project root and adapt the service name, runtime, build and start commands, plans and `healthCheckPath`, which must match the app's real health route. Check: the file is committed and the user confirms Render synced it without an error.
4. **Choose how deploys start.** Ask the user to pick one, then confirm the service's auto-deploy setting matches:
   - **On Commit** (Render's default): every push to the linked branch deploys. No workflow file.
   - **After CI Checks Pass**: Render deploys only once the repository's CI checks pass. No workflow file.
   - **Workflow-triggered**: auto-deploy **Off**; steps 5 and 6 add a GitHub Actions workflow that starts each deploy. Left on, every push deploys twice.
5. **Secrets and variables** (workflow-triggered only). Follow `resources/env-setup.md` (`specFiles.envSetupGuide`). Check: the user confirms the repository holds every name in `secrets.required` and `secrets.vars`, plus `RENDER_PRODUCTION_URL`.
6. **Workflow file** (workflow-triggered only). Copy `resources/deploy.yml` (`specFiles.deployWorkflow`) to `.github/workflows/` verbatim, then adapt only the branch name and the health check path. Build any ad hoc deploy call from `api.deployTriggerCommand`, never from memory.
7. **Verify the first deploy.** Start a deploy by the chosen route. Check: the user confirms the deploy is live with clean build and runtime logs, and the health route answers at the production URL.
**Render CLI (optional).** Only if the user wants CLI workflows: run the `cli.installCommands` entry for their platform (`cli.installCommand` is the default entry).
## Options
### Staging
A second Web Service on the same repository, on a staging branch (e.g., `develop`), with its own environment variables. Set it up as in step 2 and confirm with the user.
### Environment Groups
Define a group once, in root-level `envVarGroups` of `render.yaml` or the dashboard; a service takes its variables via a `fromGroup` entry in its `envVars`:
```yaml
    envVars:
      - fromGroup: shared-config
```
### Pull Request Previews
Two separate features, neither on by default:
- **Service previews** copy one service, set per service to Manual or Automatic. Manual creates a preview only for a pull request with the `render-preview` label or `[render preview]` in its title. A preview copies the base service's settings, database connection variables included.
- **Preview environments** copy the whole Blueprint: services, datastores and environment groups. Enable them with `previews.generation` (`manual` or `automatic`) in `render.yaml`; they need a Pro workspace plan or higher. Datastore copies start empty, and a variable is overridden for previews with `previewValue`.
Preview URL: the pull request's Render deployment link, or `RENDER_EXTERNAL_URL` inside the preview. Config's `previewUrlPattern` is an observed, undocumented convention; do not build a URL from it without checking.
### Manual Deploy
Run `api.deployTriggerCommand` from the config, substituting `{baseUrl}`, `{deployTriggerEndpoint}`, `{serviceId}` and the API key variable.
### Rollback
Rollback is a user dashboard action; triggering a deploy does not roll back. Agree the target deploy with the user, ask them to roll the service back to it, wait for them to confirm, then check the health route.
## Health Checks
During a deploy, Render checks the new instance's `healthCheckPath` before sending it traffic; if it does not pass, the deploy is cancelled and the previous version keeps serving. A running instance that keeps failing its checks is restarted.
## Common Pitfalls and Troubleshooting
### Build Issues
- **Build timeout**: `defaults.buildTimeoutMinutes` limit (from config); trim build steps or use build caching
- **Node.js version**: set the `NODE_VERSION` environment variable; without it Render reads `.node-version`, then `.nvmrc`, then `engines` in `package.json`
- **Missing system packages**: deploy with `runtime: docker` and install them in the Dockerfile. `preDeployCommand` is for migrations: it is paid-only and its filesystem changes do not reach the deployed service
### Deployment Issues
- **Port binding**: Render expects the app on the `PORT` environment variable, `defaults.httpPort` unless set. Always read `process.env.PORT`
- **Cold starts on free tier**: Free instances spin down after `defaults.freeTierIdleMinutes` of inactivity. Upgrade for always-on
- **Free Postgres expiry**: a free-plan database expires `defaults.freePostgresExpiryDays` days after creation, has no backups, and only one may be active per workspace. Use a paid plan for any database to be kept
- **Static site routing**: SPAs: rewrite all routes to `index.html`
### Preview Issues
- **Database sharing**: a service preview copies the base service's connection variables and so uses its database. Point it at a separate database, or use preview environments, whose datastores start empty
- **Cost**: each preview is a separate service instance; monitor usage on team plans
