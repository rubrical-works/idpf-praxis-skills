# Flask app with SQLite - Complete beginner-friendly example
# This file shows how to add database storage to a Flask notes app

from flask import Flask, render_template, request, redirect, g
import sqlite3

app = Flask(__name__)

DATABASE = 'notes.db'

# STEP 1: Database Connection Functions
def get_db():
    """
    Give the current request its database connection.

    What this does:
    - Opens notes.db the first time a request asks for it
      (SQLite creates the file automatically if it doesn't exist)
    - Stores it on g, Flask's per-request storage, so the same
      request reuses it
    - Sets row_factory so results come back like dictionaries
    """
    if 'db' not in g:
        g.db = sqlite3.connect(DATABASE)
        # row_factory makes each row behave like a dictionary
        # So you can do: row['text'] instead of row[0]
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(exception):
    """
    Close the connection when the request ends.

    Flask runs this even if the request failed with an error,
    so your routes never need to call close() themselves.
    """
    db = g.pop('db', None)
    if db is not None:
        db.close()

# STEP 2: Initialize Database (Create Table)
def init_db():
    """
    Set up the database table if it doesn't exist yet.
    This runs once when the app starts.

    The table has three columns:
    - id: Unique number for each note (SQLite fills it in)
    - text: The actual note content
    - created_at: When the note was created (auto-fills, in UTC)
    """
    db = get_db()

    # SQL command to create table
    # IF NOT EXISTS means: only create if table doesn't already exist
    # This makes it safe to run every time the app starts
    #
    # INTEGER PRIMARY KEY numbers new rows by itself.
    # SQLite has no date type, so the time is stored as TEXT.
    db.execute('''
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY,
            text TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # commit() saves the changes to the database file
    db.commit()

# g only exists while Flask is handling something, so at startup
# we open an "app context" by hand. The connection is closed for
# us when the block ends.
with app.app_context():
    init_db()

# STEP 3: Routes Using Database

@app.route('/')
def home():
    """
    Homepage - show all notes from database.

    Process:
    1. Get the database connection
    2. Get all notes (newest first)
    3. Render template with notes
    """
    db = get_db()

    # SQL: SELECT lists the columns we want
    #      datetime(created_at, 'localtime') turns the stored UTC time
    #      into the local time of the computer running the app
    #      FROM notes means "from the notes table"
    #      ORDER BY ... DESC means "sort by date, newest first"
    # fetchall() gets all matching rows
    notes = db.execute('''
        SELECT id, text, datetime(created_at, 'localtime') AS created_at
        FROM notes
        ORDER BY notes.created_at DESC
    ''').fetchall()

    # Pass notes to template
    # Each note will have: note['id'], note['text'], note['created_at']
    return render_template('index.html', notes=notes)

@app.route('/add', methods=['POST'])
def add_note():
    """
    Add a new note to database.

    Process:
    1. Get text from form
    2. Get the database connection
    3. Insert new note
    4. Save changes (commit)
    5. Redirect to home page
    """
    # Get the note text from the form
    note_text = request.form['note']

    db = get_db()

    # SQL: INSERT INTO notes (text) VALUES (?)
    #      ? is a placeholder - safer than putting text directly
    #      We pass the actual text as second parameter (note_text,)
    # This prevents SQL injection attacks
    db.execute('INSERT INTO notes (text) VALUES (?)', (note_text,))

    # commit() actually saves the new note to the database file
    # Without this, the note wouldn't be saved
    db.commit()

    # Redirect back to homepage to see the new note
    return redirect('/')

@app.route('/delete/<int:note_id>', methods=['POST'])
def delete_note(note_id):
    """
    Delete a note by its ID.

    Optional feature to demonstrate DELETE operation.

    This route only accepts POST. A plain link sends GET, and links
    get followed automatically (by browsers and search crawlers) or
    can be triggered from another website. Anything that changes
    data should use POST. A real public app also needs CSRF
    protection (for example the Flask-WTF extension).
    """
    db = get_db()

    # SQL: DELETE FROM notes WHERE id = ?
    #      Removes the note with matching id
    db.execute('DELETE FROM notes WHERE id = ?', (note_id,))
    db.commit()

    return redirect('/')

# STEP 4: Start the Flask Server
# There is no app.run() here: the `flask` command starts the app
# (see TO RUN). The --debug option reloads the server when you change
# code and shows detailed error pages.
# Debug mode is for your own computer only: its debugger can run any
# Python code, so never use it on a server other people can reach.

# TEMPLATE CHANGES NEEDED:
# Your index.html template needs small changes to work with database rows:
#
# OLD (with list):
# {% for note in notes %}
#     <div class="note">{{ note }}</div>
# {% endfor %}
#
# NEW (with database):
# {% for note in notes %}
#     <div class="note">
#         {{ note['text'] }}
#         <small>{{ note['created_at'] }}</small>
#         <form action="/delete/{{ note['id'] }}" method="post">
#             <button type="submit">Delete</button>
#         </form>
#     </div>
# {% endfor %}
#
# KEY CHANGES:
# - note is now a dictionary/Row object, not a string
# - Access text with note['text']
# - Can also access note['id'] and note['created_at']
# - Delete is a small form (POST), not a link

# TO RUN:
# 1. Save this as app.py
# 2. Create and activate a virtual environment (skip if you have one):
#      macOS/Linux:  python3 -m venv .venv
#                    . .venv/bin/activate
#      Windows:      py -3 -m venv .venv
#                    .venv\Scripts\activate
#      Ubuntu/Debian: if creating it fails with an "ensurepip" message,
#      install the python3-venv package first
# 3. Make sure Flask is installed: pip install flask
# 4. Run: flask run --debug
# 5. Open browser to: http://localhost:5000
#    macOS: if port 5000 is already in use, AirPlay Receiver has it.
#    Run `flask run --debug --port 5001` and open port 5001 instead.
# 6. Add some notes
# 7. Stop server (Ctrl+C)
# 8. Restart server
# 9. Notes are still there! (saved in notes.db)

# WHAT FILES YOU'LL HAVE:
# my-project/
# ├── .venv/ (your virtual environment)
# ├── app.py (this file)
# ├── notes.db (created automatically when app runs)
# └── templates/
#     └── index.html (your template, needs small changes)
