---
name: postgresql-integration
description: Guide developers through PostgreSQL setup, connection configuration, query patterns, and best practices. Use when setting up or troubleshooting a PostgreSQL connection, writing queries or transactions, using PostgreSQL with an ORM, or configuring connection pooling such as pgbouncer.
type: invokable
version: "3.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-23"
license: Complete terms in LICENSE.txt
category: database
relevantTechStack: [postgresql, sql, node, python, pg]
copyright: "Rubrical Works (c) 2026"
---
# PostgreSQL Integration
## Step 0 — Re-read Config (MANDATORY)
Read `resources/postgresql-integration.config.json` from disk and validate against `resources/postgresql-integration.config.schema.json` every invocation. It is the source of truth for default host/port, the env-var name (`DATABASE_URL`), the connection-string format, the SSL mode list, per-language client libraries (Node `pg`, Python `psycopg`) with install commands, ORM options, and the pgbouncer convention. SKILL.md must not duplicate values from the config.
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** pattern (`Skills/responsibility-gate/SKILL.md`).
- **When this fires:** before installing PostgreSQL client libraries (e.g., `pg`, `psycopg`) or adding connection, pooling and query code.
- **What is asked:** acceptance of responsibility for changes to the project's package manifest/lockfile, source files (connection/query code), and environment configuration (e.g., `DATABASE_URL`).
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. Re-fires on every later invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). `responsibility-gate` lists allowed additional options.
## Connection Setup
Format, defaults and env-var name: config.
**NEVER hardcode credentials in source code.** Read them from environment variables or a secret manager, and keep any file holding them out of version control.
**Set the host explicitly.** With no host, libpq clients (`psql`, `psycopg`) use a Unix-domain socket on Unix and `localhost` on Windows; node-postgres uses `localhost`. A different `pg_hba.conf` rule applies to each.
### SSL/TLS
For production, use `verify-full`:
```
?sslmode=verify-full
?sslmode=verify-full&sslrootcert=system   # libpq 16+, publicly signed certificate
```
Weaker modes that look safe:
- `require` - Encrypts without authenticating the server, so no man-in-the-middle protection. If a root CA file exists, libpq verifies against it as `verify-ca` does; do not rely on that
- `prefer` - The libpq default; not recommended for secure deployments
- `allow` - Tries non-SSL first and uses SSL only if the server requires it
**node-postgres differs:** `pg` 8 treats `prefer`, `require` and `verify-ca` in a connection string as `verify-full`, and `pg` 9 will switch them to the weaker libpq meanings. Write `sslmode=verify-full` explicitly. `pg` reads `sslrootcert` as a file path and has no `system` value: omit it to use Node's trust store, or give a private CA file.
## Query Patterns
**ALWAYS use parameterized queries to prevent SQL injection** (`$1` in `pg`, `%s` in `psycopg`):
```
# CORRECT - Parameterized
SELECT * FROM users WHERE id = $1

# WRONG - String interpolation (vulnerable to SQL injection)
SELECT * FROM users WHERE id = {user_id}
```
Load large datasets with `COPY`. Batch claiming and patterns to avoid: [resources/query-patterns.md](resources/query-patterns.md).
## Transaction Handling
Run every statement of a transaction on one connection: pool-level `BEGIN`/`COMMIT` may reach different connections, silently losing atomicity.
**Node (`pg`):**
```js
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amount, from]);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, to]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```
**Python (`psycopg`):**
```python
with psycopg.connect(url) as conn:
    with conn.transaction():  # commits on exit, rolls back on an exception
        conn.execute("UPDATE accounts SET balance = balance - %s WHERE id = %s", (amount, src))
        conn.execute("UPDATE accounts SET balance = balance + %s WHERE id = %s", (amount, dst))
```
### Transaction Isolation Levels
| Level | Dirty Read | Non-repeatable Read | Phantom Read | Serialization Anomaly |
|-------|------------|---------------------|--------------|-----------------------|
| READ UNCOMMITTED | Allowed by standard, not in PostgreSQL | Possible | Possible | Possible |
| READ COMMITTED | Not possible | Possible | Possible | Possible |
| REPEATABLE READ | Not possible | Not possible | Allowed by standard, not in PostgreSQL | Possible |
| SERIALIZABLE | Not possible | Not possible | Not possible | Not possible |
**PostgreSQL default:** READ COMMITTED
## Connection Pooling
Pool in production. Suggested pool settings and the provider's pooler variable: config `pooling` block.
**Sizing starting point:**
```
max_connections = (core_count * 2) + effective_spindle_count
max_connections = core_count * 2    # SSD-based systems
```
Count all application instances together; monitor and adjust to load.
## Error Handling
### Retry Strategy
- Retry SQLSTATE `40001` (serialization failure) and `40P01` (deadlock detected): roll back and rerun the **whole** transaction, including the reads and logic that chose its values. Use exponential backoff, cap the attempts (e.g., 3) and log each one.
- Do not retry a write whose commit outcome is unknown (the connection dropped around `COMMIT`) unless it is idempotent: it may already be applied.
- Constraint and syntax errors are not transient: handle or fix them.
Specific errors: [resources/common-errors.md](resources/common-errors.md).
## Resources
- [resources/setup-guide.md](resources/setup-guide.md) - Environment setup, SSL certificates, pool calculation
- [resources/query-patterns.md](resources/query-patterns.md) - Batch claiming, indexing, patterns to avoid
- [resources/common-errors.md](resources/common-errors.md) - Error troubleshooting guide
