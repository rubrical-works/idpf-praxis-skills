# Railway Environment Variable Setup
## Required GitHub Repository Secrets
### 1. RAILWAY_TOKEN
A **project token**, scoped to one environment of one project.
1. Open the project in Railway, then Project Settings > Tokens (https://railway.com)
2. Create a token for the `production` environment
3. Name it (e.g., "GitHub Actions")
4. Copy the token immediately
**Add to GitHub:** Repository > Settings > Secrets and variables > Actions > New repository secret
Tokens created in account settings are account or workspace tokens. The CLI reads those from `RAILWAY_API_TOKEN`, and they reach far more than a CI deploy needs. Set only one of the two variables.
## GitHub Actions Variables (non-secret)
Set these in Repository > Settings > Secrets and variables > Actions > Variables tab:
| Variable | Description | Example |
|----------|-------------|---------|
| `RAILWAY_SERVICE` | Service name for production deployment | `web` |
| `RAILWAY_PRODUCTION_URL` | Production URL for health checks | `https://myapp.up.railway.app` |
## Railway Service Variables
Set per service in Railway (Service > Variables tab):
| Variable | Where it comes from |
|----------|---------------------|
| `DATABASE_URL` | Provided on the database service. Each app service adds a reference: `DATABASE_URL=${{Postgres.DATABASE_URL}}` |
| `REDIS_URL` | Provided on the Redis service. Each app service adds a reference: `REDIS_URL=${{Redis.REDIS_URL}}` |
| `PORT` | Auto-injected; listen on it |
| `RAILWAY_ENVIRONMENT_NAME` | Auto-injected; current environment name |
| `RAILWAY_ENVIRONMENT_ID` | Auto-injected; current environment ID |
Use the actual database service name in the reference.
## Tips
- Use Railway's private networking for service-to-service communication (e.g., `${{web.RAILWAY_PRIVATE_DOMAIN}}`)
- Shared variables do not propagate on their own. Share each one with every service that needs it, which creates a `${{ shared.NAME }}` reference in that service
- PR environments copy their variables from the base environment, which is **production** unless you change it
