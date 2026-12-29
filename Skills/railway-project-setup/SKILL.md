---
name: railway-project-setup
description: Configure automated preview, staging, and production deployments with Railway. Use when setting up, migrating or troubleshooting Railway deployments for a GitHub repository.
type: invokable
version: "3.0.2"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-28"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [railway, docker, node, python, deployment]
copyright: "Rubrical Works (c) 2026"
---
# Skill: railway-project-setup
**Related Skills:** `ci-cd-pipeline-design` — for broader CI/CD pipeline architecture
## Step 0 — Re-read Config (MANDATORY)
Read `resources/railway-project-setup.config.json` from disk and validate against `resources/railway-project-setup.config.schema.json` at the start of every invocation. The config is the source of truth for the CLI install/login/link/init commands, all `railway` deploy subcommand templates, the required secret/var names, and the auto-injected env list. SKILL.md must not duplicate values from the config.
## Initial Setup
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** skill pattern; full contract: `Skills/responsibility-gate/SKILL.md`.
- **When this fires:** before running `cli.installCommand`, `cli.loginCommand`, or `cli.linkCommand`/`cli.initCommand` to install the Railway CLI and link/create a Railway project.
- **What is asked:** acceptance of responsibility for this skill's changes to the global npm environment, Railway account authentication, and the project's Railway service/environment bindings.
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See `responsibility-gate` for allowed additional options.
### Prerequisites
- Railway account (Free, Hobby, Pro or Enterprise plan)
- GitHub repository with push access
### Linking Your Project
Run these in order, using the `cli.*` commands from the config:
1. Pass the Responsibility Acknowledgement Gate above
2. If the CLI is missing, run `cli.installCommand`
3. Run `cli.loginCommand` (interactive; the user completes it)
4. Ask whether the Railway project already exists, then run **one** of `cli.linkCommand` (existing) or `cli.initCommand` (new)
5. Confirm it succeeded before going on
## Environment Configuration
### Required Secrets
Secret and variable names: config `secrets.required`, `secrets.vars`. `RAILWAY_TOKEN` is a **project token**, created in Project Settings > Tokens and scoped to one environment. Account and workspace tokens go in `RAILWAY_API_TOKEN` and are broader than CI needs.
### Environment Variables
- Set variables per service (Service > Variables tab); they are scoped to environments
- A shared variable does not propagate on its own: share it with each service that needs it
- An app service gets a database URL only through a reference variable
- Do not shadow the names in `autoInjectedEnv`
Full guide: `resources/env-setup.md`.
## GitHub Integration
### Native GitHub Integration
Connect the GitHub repository in Railway. Source repository and trigger branch are set in **each service's settings**; pushes to that branch auto-deploy. Turn on **Wait for CI** there to hold a deploy until GitHub workflows pass.
### GitHub Actions Deployment
For more control:
1. Copy `resources/deploy.yml` to `.github/workflows/`
2. Add the `RAILWAY_TOKEN` secret (production project token) and the `RAILWAY_SERVICE` and `RAILWAY_PRODUCTION_URL` variables
3. Adapt the branch name and health check path
4. Disable autodeploy on that service, or each push deploys twice
The deploy step in that workflow:
```yaml
  run: railway up --service ${{ vars.RAILWAY_SERVICE }} --ci
```
### CLI Version Pin
Keep the Railway CLI at an exact version, never `latest`, a range or no version. The workflow installs it from npm and then runs it with the deploy token, so an unpinned install runs whatever npm serves that day with that token. `cli.installCommand` and the workflow's install step carry the version.
To update it, get the current release with `npm view @railway/cli version`, read its release notes, then write that version into the workflow's install step. When changing this skill, change `cli.installCommand` and `resources/deploy.yml` together. A workflow already on a newer exact version keeps it; do not move it back to the config's.
## PR Environments (Preview Deployments)
Railway creates a temporary environment per PR, deleted on merge or close. This is the skill's preview path; `deploy.yml` deploys production only.
### Enabling PR Environments
1. **Choose the base environment first.** PR environments copy **production** by default, including its variables and secrets. Set the base to a staging environment in the project settings.
2. Enable PR environments (Project Settings > Environments)
Each PR environment gets:
- Its own service instances
- Database services with **new, empty volumes**: no data is copied, so seed test data with an idempotent pre-deploy command
- Variables copied from the base environment
### Limitations
- PR environments share the project's resource limits
- Some external services may need manual configuration per PR
## Deployment Strategies
### Staging Environment
Create an environment named `staging` and set its services' trigger branch (e.g., `develop`). Use it as the PR environment base.
### Manual Deployment
Use `deployCommands.up` (substitute `{service}`) or `deployCommands.upWithEnv` (substitute `{service}` and `{environment}`) from the config.
### Rollback
The CLI has no rollback command; rolling back to an older deployment happens in the dashboard.
1. List deployments with `deployCommands.listDeployments`
2. Confirm the target deployment with the user
3. In Railway: service > Deployments > the target's three-dot menu > **Rollback**
4. Check logs and the health endpoint
Rollback works only while the image is retained: 24 hours on Free and Trial, 72 on Hobby, 120 on Pro, 360 on Enterprise. For older deployments, or to rebuild the latest one, use Redeploy (`deployCommands.redeploy` covers the latest).
## Monitoring and Debugging
### Deployment Logs
Use `deployCommands.logs` (substitute `{service}`) for live streams or `deployCommands.logsForDeployment` (substitute `{deploymentId}`) for a specific past deployment.
### Health Checks
Set `healthcheck` and `healthcheckTimeout` on the service in `.railway/railway.ts` (see `resources/railway.ts`).
## Common Pitfalls and Troubleshooting
### Build Issues
- **Railpack detection failure**: include standard manifest files (`package.json`, `requirements.txt`, etc.) or add a Dockerfile, which Railway uses when present
- **Missing system packages**: set `RAILPACK_BUILD_APT_PACKAGES` or `RAILPACK_DEPLOY_APT_PACKAGES`, or declare them in `railpack.json`; Railpack does not read `nixpacks.toml`
- **Build timeout**: exclude unnecessary files with `.railwayignore`
### Deployment Issues
- **App unreachable**: listen on `0.0.0.0:$PORT`, not a fixed port
- **Database connections exhausted or dropped**: add Railway's PgBouncer (Postgres service > Database > Config > Connection Pooling). `DATABASE_URL` then goes through the pooler; use `DATABASE_UNPOOLED_URL` for migrations and session features
- **Cold starts**: Free plan services sleep after 5 to 10 minutes without outbound traffic. On paid plans a service sleeps when its Serverless setting is on. The first request to a sleeping service may return 502
### CI/CD Issues
- **`railway` fails right after a successful install**: npm 12 blocks the package's install script; use `cli.installCommand`
- **Token scoping**: a project token works only in the environment it was created for
- **Service targeting**: always specify `--service` in multi-service projects
- **Environment isolation**: check the PR environment base before enabling PR environments
## Configuration Reference
### Infrastructure as Code (`.railway/railway.ts`)
`resources/railway.ts` is a template. Install the SDK with `iac.installSdk`, then:
- **New project**: `iac.init`, edit the file, `iac.plan`, `iac.apply`
- **Existing project**: `iac.pull` first, so current variables and volumes are declared, then `iac.plan` and `iac.apply`
Read the plan before applying: an apply can delete a volume the file leaves out.
### Migrating from `railway.toml` / `railway.json`
Config as Code is deprecated, new services cannot use it, and existing files stop being read on 2027-01-01.
1. Run `iac.migrate`: it writes `.railway/railway.ts` and changes nothing in Railway
2. Run `iac.cutover` to clear the services' Config File path
3. Run `iac.plan`, review it, then `iac.apply`
4. Only then delete the old file and push
## Resources
- `resources/railway-project-setup.config.json`: volatile knobs, re-read at every invocation
- `resources/railway-project-setup.config.schema.json`: config JSON Schema
- `resources/railway.ts`: IaC template
- `resources/deploy.yml`: production deploy workflow
- `resources/env-setup.md`: env var setup guide
