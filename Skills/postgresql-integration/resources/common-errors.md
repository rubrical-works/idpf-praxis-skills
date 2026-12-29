# PostgreSQL Common Errors
**Version:** v0.35.0
## Connection Errors
### ECONNREFUSED
**Error:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
**Causes:**
- PostgreSQL server not running
- Wrong host or port
- Firewall blocking connection
**Solutions:**
1. Start PostgreSQL server:
   ```bash
   # Linux
   sudo systemctl start postgresql

   # macOS (Homebrew formulae are versioned: use the major version you installed)
   brew list | grep postgresql
   brew services start postgresql@18
   ```
2. Verify server is listening:
   ```bash
   pg_isready -h localhost -p 5432

   # List the listening socket
   ss -ltn | grep 5432        # Linux
   netstat -an | grep 5432    # macOS
   ```
3. Check postgresql.conf for listen_addresses
### ETIMEDOUT
**Error:**
```
Error: connect ETIMEDOUT
```
**Causes:**
- Network connectivity issue
- Firewall rules
- Server overloaded
**Solutions:**
1. Test network connectivity:
   ```bash
   ping db-host
   telnet db-host 5432
   ```
2. Increase connection timeout:
   ```
   ?connect_timeout=30
   ```
3. Check cloud provider security groups
### Authentication Failed
**Error:**
```
FATAL: password authentication failed for user "username"
```
**Causes:**
- Wrong password
- User doesn't exist
- pg_hba.conf configuration
**Solutions:**
1. Verify credentials:
   ```bash
   psql -h host -U user -d database
   ```
2. Check user exists:
   ```sql
   SELECT usename FROM pg_user;
   ```
3. Review pg_hba.conf:
   ```
   # IPv4 local connections:
   host    all    all    127.0.0.1/32    scram-sha-256
   ```
   MD5 password authentication is deprecated. To migrate from `md5`: confirm the clients support SCRAM, set `password_encryption = 'scram-sha-256'` in `postgresql.conf` and reload, reset each user's password (`\password username` in psql), then change `pg_hba.conf` to `scram-sha-256`.
### SSL Required
**Error:**
```
FATAL: no pg_hba.conf entry for host "x.x.x.x", user "u", database "d", no encryption
```
**Causes:**
- Server requires SSL but client not using it
**Solutions:**
1. Add sslmode to connection string:
   ```
   ?sslmode=verify-full
   ```
   For a publicly signed certificate, libpq 16+ clients add `&sslrootcert=system`; for a private CA, set `sslrootcert` to the CA file. `sslmode=require` encrypts without authenticating the server: use it only where verification is impossible.
2. Or update pg_hba.conf to allow non-SSL (not recommended for production)
## Query and Constraint Errors
### Relation or Column Does Not Exist
```
ERROR: relation "tablename" does not exist
ERROR: column "columnname" does not exist
```
- Unquoted identifiers fold to lower case. A name created with capitals must be quoted exactly: `SELECT "ColumnName" FROM "TableName";`
- The table may be in a schema outside `search_path`: check `SHOW search_path;` or qualify the name (`schema_name.table_name`).
### Not Null Violation
```
ERROR: null value in column "column" of relation "table" violates not-null constraint
```
Supply the value, or give the column a default.
## Connection Limits
The two "too many" errors have different limits:
- `too many connections for role` is that role's `CONNECTION LIMIT`: raise it (`ALTER ROLE name CONNECTION LIMIT 50;`) or shrink the pools. Raising `max_connections` does not lift a role limit.
- `sorry, too many clients already` is the server-wide limit: release connections, pool them (PgBouncer), or increase `max_connections` in `postgresql.conf`.
## Transaction Errors
```
ERROR: could not serialize access due to concurrent update
ERROR: deadlock detected
```
- Roll back and retry the whole transaction (SQLSTATE `40001` and `40P01`).
- Lock rows in a consistent order and keep transactions short.
- For work queues, `FOR UPDATE SKIP LOCKED` avoids waiting on rows another worker holds; `NOWAIT` fails at once instead of waiting.
