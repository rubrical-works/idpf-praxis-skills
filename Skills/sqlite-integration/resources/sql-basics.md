# SQL Basics for Beginners
**Version:** v0.36.0
## What is SQL?
SQL (Structured Query Language) is the language used to talk to databases.
## The Four Main Operations (CRUD)
- **C**reate - Add new data
- **R**ead - Get existing data
- **U**pdate - Change existing data
- **D**elete - Remove data
## Basic SQL Commands
### CREATE TABLE - Make a New Table
```sql
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```
`IF NOT EXISTS` means "only if it isn't there yet", so it is safe to run every time the app starts.
**Column types:** `INTEGER` (whole numbers), `TEXT` (strings), `REAL` (decimals)
**Dates and times:** SQLite has no separate date type. It keeps dates as text or numbers, which its date functions understand; use `TEXT`. `CURRENT_TIMESTAMP` saves the current time in UTC, as text like `2026-01-15 10:30:00`; show it in local time with `datetime(created_at, 'localtime')`.
**Constraints:**
- `PRIMARY KEY` - Unique identifier for each row. An `INTEGER PRIMARY KEY` is filled in automatically when you leave it out
- `AUTOINCREMENT` - Optional, and usually not needed. Add it only if the id of a deleted row must never be used again
- `NOT NULL` - This field is required
- `DEFAULT value` - Use this value if none provided
### INSERT - Add New Data
```sql
INSERT INTO notes (text) VALUES ('Buy milk');
```
**With placeholder (safer):**
```sql
INSERT INTO notes (text) VALUES (?);
```
Then pass the actual text separately (prevents SQL injection)
### SELECT - Get Data
**Get everything:**
```sql
SELECT * FROM notes;
```
**Get specific columns:**
```sql
SELECT id, text FROM notes;
```
**Get with condition:**
```sql
SELECT * FROM notes WHERE id = 5;
```
**Get and sort:**
```sql
SELECT * FROM notes ORDER BY created_at DESC;
```
- `ASC` = Ascending (A→Z, 1→10, oldest→newest)
- `DESC` = Descending (Z→A, 10→1, newest→oldest)
### UPDATE - Change Existing Data
```sql
UPDATE notes SET text = 'Buy bread' WHERE id = 5;
```
**Warning:** Always use WHERE or you'll update ALL rows!
```sql
UPDATE notes SET text = 'Oops';  -- Changes ALL notes to 'Oops'!
```
### DELETE - Remove Data
```sql
DELETE FROM notes WHERE id = 5;
```
**Warning:** Without WHERE, deletes EVERYTHING!
```sql
DELETE FROM notes;  -- Deletes all notes! 💥
```
## Common Patterns
### Search for text containing word
```sql
SELECT * FROM notes WHERE text LIKE '%milk%';
```
`%` is a wildcard (matches anything)
- `%milk%` - contains "milk" anywhere
- `milk%` - starts with "milk"
- `%milk` - ends with "milk"
### Count rows
```sql
SELECT COUNT(*) FROM notes;
```
### Get most recent
```sql
SELECT * FROM notes ORDER BY created_at DESC LIMIT 1;
```
### Get multiple with OR
```sql
SELECT * FROM notes WHERE id = 5 OR id = 10;
```
### Get multiple with AND
```sql
SELECT * FROM notes WHERE text LIKE '%important%' AND created_at > '2024-01-01';
```
## SQL Injection (Security!)
**NEVER do this:**
```python
# Python example - DANGEROUS!
note_id = request.form['id']
conn.execute(f"DELETE FROM notes WHERE id = {note_id}")
```
**Why it's dangerous:**
If someone sends the id `0 OR 1=1`, the SQL becomes:
```sql
DELETE FROM notes WHERE id = 0 OR 1=1
```
`1=1` is always true, so this deletes every note!
**ALWAYS do this:**
```python
# Python example - SAFE
note_id = request.form['id']
conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
```
The `?` placeholder sends the value to the database separately from the SQL, so it is never read as code.
## Common SQL Errors
- **"no such table: notes"** - Table doesn't exist; run CREATE TABLE first
- **"no such column: txt"** - Typo in column name (text vs txt)
- **"UNIQUE constraint failed"** - Duplicate value in UNIQUE column, usually PRIMARY KEY
- **"NOT NULL constraint failed"** - NULL into NOT NULL column; provide a value
## Practice Exercises
1. **Add a note:** `INSERT INTO notes (text) VALUES ('My first note');`
2. **See all notes:** `SELECT * FROM notes;`
3. **Find a specific note:** `SELECT * FROM notes WHERE id = 1;`
4. **Update a note:** `UPDATE notes SET text = 'Updated text' WHERE id = 1;`
5. **Delete a note:** `DELETE FROM notes WHERE id = 1;`
## Next Steps
- Once comfortable with basics, learn JOINs (combining tables), indexes (faster searches), transactions (grouping operations), foreign keys (linking tables)
- For beginners: master these basic operations first!
