# Render Environment Variable Setup
Dashboard layouts change, so each item states the outcome to reach. Ask the user what they see and wait for them to confirm it.
## Required GitHub Repository Secrets
### 1. RENDER_API_KEY
Outcome: a Render API key, created from the Render account settings, that is limited to the workspace holding the service and has **only the Deploys: Run permission**. Every other permission stays unset: a full-access key gives CI far more than a deploy needs. Render shows the key once, so the user copies it straight into the secret.
Outcome: the GitHub repository has an Actions secret named `RENDER_API_KEY` holding that key.
**Narrower alternative:** a deploy hook URL for the service starts a deploy with one HTTP request and needs no API key. The URL is itself a credential, so it is stored as a secret (Render's own example names it `RENDER_DEPLOY_HOOK_URL`), and the workflow's trigger step calls it instead of the API.
## GitHub Actions Variables (non-secret)
Outcome: the GitHub repository has these Actions variables:
| Variable | Description | Example |
|----------|-------------|---------|
| `RENDER_SERVICE_ID` | Service ID for deployment API calls | `srv-xxxxxxxxxxxx` |
| `RENDER_PRODUCTION_URL` | Production URL for health checks | `https://my-app.onrender.com` |
## Render Service Variables
Set on the service in Render, or in the `envVars` of `render.yaml`:
| Variable | Scope | Description |
|----------|-------|-------------|
| `DATABASE_URL` | Auto-injected | Database connection (for Render databases) |
| `PORT` | Auto-injected | The port the app must listen on |
| `RENDER` | Auto-injected | Set to `true` in Render environments |
| `RENDER_EXTERNAL_URL` | Auto-injected | Public URL of the service |
| `IS_PULL_REQUEST` | Preview only | Set to `true` in pull request previews |
When the user saves a variable change in the dashboard, Render asks whether to deploy. With the save-only choice, the service keeps its old values until its next deploy.
## Tips
- Secret files (certificates, keys) can be stored as Render secret files, not env vars
