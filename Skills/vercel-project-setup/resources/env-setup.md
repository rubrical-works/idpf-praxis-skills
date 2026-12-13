# Vercel Environment Variable Setup
## Repository Credentials for GitHub Actions
Config `secrets.required` lists each credential the workflow needs: its name, where it comes from, and whether it is a repository variable or a secret. SKILL.md Step 2 sets them with `gh variable set <NAME>` and `gh secret set <NAME>`.
### VERCEL_TOKEN (fallback only)
Skip it when the workflow authenticates with OIDC (SKILL.md Step 3). Otherwise create an access token whose scope is this one project, not the team or the full account, with an explicit expiration. Copy the value when shown (not shown again), and replace the secret before the token expires.
## Environment-Specific Variables
Set in the project's Environment Variables settings or with `vercel env add`. Choose a type for each: Secret for credentials (write-only after saving; `vercel env add --type secret`), Config for values team members may need to read (`--type config`).
| Variable | Type | Production | Preview | Development | Description |
|----------|------|:----------:|:-------:|:-----------:|-------------|
| `DATABASE_URL` | Secret | Yes | Yes | Yes | Database connection string |
| `API_KEY` | Secret | Yes | Yes | No | External API key |
| `NEXT_PUBLIC_API_URL` | Config | Yes | Yes | Yes | Public API endpoint |
| `SENTRY_DSN` | Config | Yes | Yes | No | Error tracking |
## Tips
- Preview variables apply to every preview deployment; branch-specific Preview values override them for one branch.
- A changed variable takes effect only in a new deployment.
- `vercel env pull .env.local` syncs variables locally.
