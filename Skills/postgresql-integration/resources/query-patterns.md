# PostgreSQL Query Patterns
**Version:** v0.35.0
## Batch Processing
**Claim a batch of jobs without workers blocking each other:**
```sql
WITH batch AS (
  SELECT id
  FROM pending_jobs
  WHERE status = 'pending'
  ORDER BY priority DESC, created_at
  LIMIT $1
  FOR UPDATE SKIP LOCKED
)
UPDATE pending_jobs
SET status = 'processing', started_at = NOW()
WHERE id IN (SELECT id FROM batch)
RETURNING *;
```
## Indexing
Foreign key columns are not indexed automatically. Check each plan with `EXPLAIN ANALYZE` before and after adding an index.
### Avoid These Patterns
**Functions on indexed columns:**
```sql
-- Bad: prevents index use
WHERE LOWER(email) = 'test@example.com'

-- Good: use expression index or store lowercase
WHERE email = 'test@example.com'
```
**Leading wildcards:**
```sql
-- Full table scan without a trigram index
WHERE name LIKE '%smith'

-- Good: a pg_trgm index serves LIKE and ILIKE that are not left-anchored
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_users_name_trgm ON users USING gin (name gin_trgm_ops);
```
Full-text search matches words, so it does not replace substring search.
**OR with different columns** is not a problem by itself. Index each column: the planner can combine the indexes for `OR` (BitmapOr).
```sql
SELECT * FROM users WHERE email = $1 OR phone = $2;
```
Try `UNION` only if `EXPLAIN ANALYZE` shows a poor plan; it also removes duplicate rows.
