# PostgreSQL Setup Guide
**Version:** v0.33.0
## Environment Setup
### 1. Install PostgreSQL Client Library
**Python and Node.js:** use the install commands in the `clientLibraries` block of [postgresql-integration.config.json](postgresql-integration.config.json).
- `psycopg2` is the legacy Python driver: still maintained, but without new features. Its `psycopg2-binary` wheel is for development and testing, not production.
- node-postgres has pooling built in, with no separate install: `import { Pool } from "pg"`.
**Ruby:**
```bash
gem install pg
```
**Go:**
```bash
go get github.com/lib/pq
# or
go get github.com/jackc/pgx/v5
```
### 2. Configure Environment Variables
Follow this order so credentials are never committed:
1. Add `.env` to `.gitignore`.
2. Run `git check-ignore .env`. It must print `.env`; if it prints nothing, the file is not ignored or is already tracked, so stop and fix that first.
3. Only then write `.env`. If one exists, add the missing keys; do not overwrite it.
```
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
PGUSER=myuser
PGPASSWORD=mypassword
PGHOST=localhost
PGPORT=5432
PGDATABASE=mydb
```
### 3. Verify Connection
```bash
psql -h localhost -U myuser -d mydb -c "SELECT 1"
```
In production use `sslmode=verify-full` and set `connect_timeout` (e.g., 10 seconds). Without `-h` or `PGHOST`, `psql` uses a Unix-domain socket on Unix.
## Production Configuration
### SSL Certificate Setup
Use `sslmode=verify-full`. `require` encrypts but does not protect against a man-in-the-middle.
1. Publicly signed server certificate (libpq 16+ clients such as `psql` and `psycopg`):
```
?sslmode=verify-full&sslrootcert=system
```
2. Private CA: get the CA certificate from your hosting provider and give its path:
```
?sslmode=verify-full&sslrootcert=/path/to/ca.crt
```
3. Only if the server requires client certificates, add `&sslcert=/path/to/client.crt&sslkey=/path/to/client.key`.
node-postgres has no `sslrootcert=system`: omit `sslrootcert` to use Node's trust store.
### Pool Size per Instance
```
Available connections = PostgreSQL max_connections - reserved_connections
Per-instance pool = Available connections / number_of_app_instances
```
## Troubleshooting
See [common-errors.md](common-errors.md).
