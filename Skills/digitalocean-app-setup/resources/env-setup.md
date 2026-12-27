# DigitalOcean Environment Variable Setup
## Required GitHub Repository Secrets
### 1. DIGITALOCEAN_ACCESS_TOKEN
The config's `secrets.required[].source` says where the token is created. Ask the user what the token page shows rather than describing a click path. When they create the token:
- Give it a name and an expiration.
- Choose **Custom Scopes** and grant only the App Platform scopes the workflow needs: it creates, updates and deletes apps. Avoid **Full Access** for a CI token.
- Scopes cannot be edited after the token is created, so a token with the wrong scopes is replaced, not changed.
- The token is shown only once: copy it before leaving the page.
**Add to GitHub:** Repository > Settings > Secrets and variables > Actions > New repository secret
## GitHub Actions Variables (non-secret)
Set in Repository > Settings > Secrets and variables > Actions > Variables tab:
| Variable | Description | Example |
|----------|-------------|---------|
| `DO_PRODUCTION_URL` | Production URL for health checks | `https://my-app-xxxxx.ondigitalocean.app` |
## App-Level Environment Variables
Set in the app spec, or in the DigitalOcean dashboard's app-level environment variable settings:
| Variable | Scope | Description |
|----------|-------|-------------|
| `NODE_ENV` | App-level | Runtime environment |
| `DATABASE_URL` | Component | Database connection string |
| `PORT` | Auto-injected | Set from the service's `http_port` field |
## Tips
- Use app-level env vars for values shared across all components
- Component-level vars override app-level vars with the same key
- Encrypt sensitive values by setting `type: SECRET` in the app spec
- A spec value written as `${NAME}` is filled from the `env` of the workflow step that runs the deploy action, so a repository secret can reach the app without being committed
- Each PR preview is a separate app built from the in-repo spec: it gets the env vars that spec declares and inherits none from another app
