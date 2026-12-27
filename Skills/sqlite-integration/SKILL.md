---
name: sqlite-integration
description: Adds SQLite database storage to a Flask or Sinatra app with beginner-friendly code examples and teaching comments. Use when a beginner's app keeps data in lists or arrays and they ask how to save data permanently, keep it after a server restart, or add a database.
type: invokable
version: "2.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-22"
license: Complete terms in LICENSE.txt
category: database
relevantTechStack: [sqlite, sql, flask, sinatra, python, ruby]
copyright: "Rubrical Works (c) 2026"
---
# SQLite Integration for Beginners
## Step 0 — Re-read Config (MANDATORY)
Read `resources/sqlite-integration.config.json` from disk and validate against `resources/sqlite-integration.config.schema.json` every invocation. It is the source of truth for the file-extension convention, per-language driver choices (Python `sqlite3`, Ruby `sqlite3` gem, Node `better-sqlite3`) with install commands, schema conventions (primary key, timestamp), and the starter `notes` table CREATE statement. Do not duplicate config values here.
## Prerequisites Check
Before adding database, user should: have a working Flask or Sinatra app; understand routes and templates; have at least one feature using list/array storage; understand the "data disappears on restart" problem; be comfortable with basic programming concepts.
## What is SQLite?
**Beginner explanation:**
```
SQLite is a database that stores data in a file.

Think of it like this:
- List/Array: Like writing notes on a whiteboard
  - Fast and easy
  - Disappears when you turn off the server (erase board)

- SQLite: Like writing in a notebook
  - Data saved to a file (notes.db)
  - Stays there even after server stops
  - Can search, sort, and organize data easily

Perfect for beginners because:
✓ No server setup needed
✓ Just a file in your project
✓ Built into Python
✓ Easy to learn SQL basics
✓ Can upgrade to PostgreSQL/MySQL later
```
## Key Concepts to Teach
### 1. Database = Organized Storage
```
Database has TABLES (like spreadsheets)
Each table has:
- COLUMNS: What kind of data (id, name, email)
- ROWS: Actual data entries

Example "notes" table:
┌────┬─────────────────┬────────────────────┐
│ id │ text            │ created_at         │
├────┼─────────────────┼────────────────────┤
│ 1  │ Buy milk        │ 2024-01-15 10:30   │
│ 2  │ Call doctor     │ 2024-01-15 11:45   │
│ 3  │ Finish homework │ 2024-01-15 14:20   │
└────┴─────────────────┴────────────────────┘
```
### 2. SQL = Language for Databases
```
SQL (Structured Query Language) tells database what to do:

CREATE TABLE - Make new table
INSERT INTO  - Add data
SELECT       - Get data
UPDATE       - Change data
DELETE       - Remove data

It reads almost like English!
```
### 3. Connection = Open the Database File
```
Before using database:
1. CONNECT to database file (open it)
2. DO something (add, get, update data)
3. COMMIT (save changes)
4. CLOSE connection (close the file)

Like opening a notebook, writing something, closing it.
```
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** pattern (`Skills/responsibility-gate/SKILL.md`).
- **When this fires:** before modifying the app to add SQLite (source edits, Ruby gems for Sinatra, a `notes.db` file on disk).
- **What is asked:** acceptance of responsibility for changes to application source files, the Ruby gem environment (Sinatra path), and the filesystem (new `notes.db`).
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation; re-fires every run that proposes an execution path, never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). `responsibility-gate` lists allowed additional options.
## Implementation Steps
### Step 1: Understand the Transition
**Current code (using list):**
```python
notes = []  # Data in RAM - disappears when server stops

@app.route('/')
def home():
    return render_template('index.html', notes=notes)

@app.route('/add', methods=['POST'])
def add():
    notes.append(request.form['note'])
    return redirect('/')
```
**Problem:** Restart server → notes disappear
**After adding SQLite:** Data saved in `notes.db` file → persists forever
### Step 2: Choose Your Framework
Direct user to the example:
- **Flask users:** See `resources/flask-sqlite-example.py`
- **Sinatra users:** See `resources/sinatra-sqlite-example.rb`
- **SQL basics:** See `resources/sql-basics.md`
Examples are references, not replacements for the learner's app.
### Step 3: Convert the Learner's App
In order, keeping the learner's route and field names:
1. Read the existing app and its template.
2. Install what the app needs:
   - **Flask:** `sqlite3` is built into Python; there is nothing to install for it.
   - **Sinatra:** if the project has a Gemfile, add the config's `gemfileEntry` and run `bundle install`; otherwise run the config's `installCommand`. The example's "TO RUN" comments list the other gems Sinatra needs (server and HTML escaping); add them the same way.
3. Add the import and the connection code.
4. Create the table before any route queries it.
5. Convert every route that reads or writes the list.
6. Update the template from string access to row access.
7. Restart the server and confirm a note persists.
## Teaching Approach
Explain each SQL statement the app uses in plain language (CREATE TABLE, INSERT, SELECT), using `resources/sql-basics.md`.
## Common Questions
**Q: Where is the database file?** In your project folder: `notes.db`, visible after running the app once.
**Q: Can I look inside the database?** Yes! DB Browser for SQLite (free, visual), sqlite3 command line, VS Code extensions.
**Q: What if I make a mistake?** You can start over by deleting the database. This loses every note and cannot be undone, so:
1. Stop the server
2. Confirm losing all the notes is acceptable (or copy `notes.db` somewhere safe first)
3. Delete `notes.db`
4. Start the server; a new empty database is created
**Q: Do I need to install SQLite?** Python: built-in, no installation needed. Ruby: install the gem (see Step 3, item 2).
**Q: Will my HTML template need changes?** Minor changes - see examples for template adjustments
**Q: What about SQL injection?** We use `?` placeholders (prepared statements) - this is safe. Never put user input directly in SQL!
## Testing the Database
**Test 1: Add a note** - add note through form, restart server, check note still there ✓
**Test 2: Check database file** - `notes.db` should exist in project folder; size should grow as you add notes
**Test 3: Delete database file**
Use a throwaway database, or back up `notes.db` first: this erases every note.
Stop server, delete `notes.db`, start server: new empty database created.
## Migration Path
- **Phase 1: Basic SQLite (start here)** - single table; simple queries, then UPDATE and search/filter; no relationships
- **Phase 2: Multiple tables (later)** - users and notes separately; foreign keys linking them
- **Phase 3: More advanced (much later)** - complex queries, JOIN operations, indexes for speed
- **Phase 4: Production database (way later)** - PostgreSQL or MySQL; same SQL concepts apply!
## Troubleshooting
**"sqlite3.OperationalError: no such table"** - Table not created: run `init_db()`; check `CREATE TABLE` ran
**"Database is locked"** - Another program has database open: close DB Browser or other tools, restart server
**"No such column"** - Typo in column name: check exact spelling in SQL
**Template shows weird data format** - Need to access dict/Row correctly; see framework examples for proper syntax
