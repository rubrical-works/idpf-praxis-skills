# vercel-project-setup Rationale

Why the skill is shaped as it is. SKILL.md references `resources/vercel-project-setup.config.json` for volatile values; this doc records the reasons behind them.

## Why the CLI prebuilt flow is the primary deploy path

`resources/deploy.yml` runs Vercel's own CLI flow: `vercel pull` (`deployCommands.pull`), `vercel build` (`deployCommands.build`), then `vercel deploy --prebuilt` (`deployCommands.deployPrebuilt`). The build runs once, in Actions, and Vercel deploys the output as built. The flow uses only Vercel's CLI and Vercel's `vercel/authenticate-cli-action` (`ciAuth.oidcAction`), so the deploy path depends on no third-party action.

## The third-party action is the alternative

`amondnet/vercel-action@v42` (config `githubAction.uses`) remains the alternative for a workflow that prefers one action step over three CLI steps; the header of `resources/deploy.yml` shows the swap. The pin lives in the config: bump it there when you upgrade. v42 runs on Node 24. Its input names (`githubAction.tokenInput`, `githubAction.orgIdInput`, `githubAction.projectIdInput`) are the action's stable contract, and every example passes both the org id and the project id: the action needs both to target the right project.

## Why OIDC is preferred over a long-lived token

With OIDC the job (given `id-token: write`, `ciAuth.jobPermission`) exchanges its GitHub OIDC token for a short-lived Vercel token through `ciAuth.oidcAction`, after a Vercel CLI OIDC policy (`ciAuth.policyCommand`) allows the repository. There is no secret to store, leak or rotate. `VERCEL_TOKEN` is kept only as the fallback when OIDC is not set up, and then as a token scoped to this one project with an explicit expiration (`resources/env-setup.md`). The config marks it with a `when` note so setup skips it once OIDC works.

## Why the org and project ids are repository variables

`VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` come from `.vercel/project.json` after `vercel link`. They identify the team and project but grant nothing, so they are repository variables (`vars.*`, `store: "variable"` in `secrets.required`), not secrets. Keeping them as variables leaves them readable in workflow logs and settings, and keeps the secret store for what is sensitive: the fallback token and the `VERCEL_AUTOMATION_BYPASS_SECRET` the health check uses to reach protected deployments.

## CLI commands moved into config

`vercel ls`, `vercel rollback`, `vercel inspect`, `vercel promote`, `vercel curl`, `vercel dev`: every subcommand template lives in `deployCommands`/`cli`. Vercel CLI changes shape between major versions (e.g., the meaning of bare `vercel` shifted in v23+); pinning the templates here means a CLI major bump is a JSON edit + version-tested in this skill's test, not a hunt-and-replace through prose.

## Build logs and runtime logs are separate templates

Build output and runtime output come from different commands. `deployCommands.buildLogs` is `vercel inspect {deploymentUrl} --logs`, which prints a deployment's build log. `deployCommands.logs` is `vercel logs --deployment {deploymentUrl}`, which returns that deployment's runtime log entries; it does not stream (`--follow` is deprecated), so the skill says to run it again for newer entries rather than promising a live tail.

## Wizard prose removal

Dashboard navigation ("Settings > Environment Variables", "Project > Deployments > Functions tab", "Settings > Tokens") was removed and replaced with prompts that ask the user what they see. The Vercel dashboard reorganizes frequently.

## Production flag isolated

The `--prod` flag is recorded as `deployCommands.deployProductionFlag` rather than baked into a deploy command template. This is a deliberate isolation — the same base deploy command serves preview and production, and the only difference is whether `--prod` is appended.
