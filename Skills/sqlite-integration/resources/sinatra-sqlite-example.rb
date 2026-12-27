# Sinatra app with SQLite - Complete beginner-friendly example
# This file shows how to add database storage to a Sinatra notes app

require 'sinatra'
require 'sqlite3'
require 'erubi'

# Sinatra does NOT escape <%= %> output unless you turn it on.
# Without this line, a note containing <script> would run in the browser.
# If you have views/layout.erb, write <%== yield %> there (two = signs),
# or the page shows up as raw HTML text.
set :erb, escape_html: true

# STEP 1: Create Database Connection
# This opens (or creates) the notes.db file
# We store it in a constant (DB) so it's available everywhere
DB = SQLite3::Database.new 'notes.db'

# Make results come back as hashes (Ruby's version of dictionaries)
# So you can do: note['text'] instead of note[0]
DB.results_as_hash = true

# STEP 2: Create Table if it Doesn't Exist
# This runs once when the app starts
# <<-SQL is a "heredoc" - multi-line string in Ruby
DB.execute <<-SQL
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
SQL

# Explanation of table structure:
# - id: Unique number for each note (INTEGER PRIMARY KEY fills it in)
# - text: The actual note content (TEXT type, NOT NULL means required)
# - created_at: When note was created (auto-fills with the current UTC
#   time; SQLite has no date type, so it is stored as TEXT)

# STEP 3: Routes Using Database

# Homepage - Show all notes
get '/' do
  # SQL: Get all notes, sorted by newest first
  # datetime(created_at, 'localtime') turns the stored UTC time into
  # the local time of the computer running the app
  # DESC = descending (newest first)
  # ASC would be ascending (oldest first)
  @notes = DB.execute(<<-SQL)
    SELECT id, text, datetime(created_at, 'localtime') AS created_at
    FROM notes
    ORDER BY notes.created_at DESC
  SQL

  # @notes is now an array of hashes
  # Each hash has: note['id'], note['text'], note['created_at']

  # Render the template with @notes available
  erb :index
end

# Add new note
post '/add' do
  # Get the note text from the form
  # params is a hash containing form data
  # 'note' is the name of the input field in HTML form
  note_text = params['note']

  # SQL: Insert new note into database
  # ? is a placeholder - safer than putting text directly
  # The values for the placeholders always go in an array: [ ]
  # This prevents SQL injection (security!)
  DB.execute('INSERT INTO notes (text) VALUES (?)', [note_text])

  # Redirect back to homepage
  # The browser will load '/' again, showing the new note
  redirect '/'
end

# Delete note (optional - demonstrates DELETE)
# This is a POST route, not GET: links get followed automatically and can
# be triggered from other websites, so changing data should use POST.
# A real public app also needs CSRF protection.
post '/delete/:id' do
  # :id in the route becomes params['id']
  note_id = params['id']

  # SQL: Delete the note with matching id
  DB.execute('DELETE FROM notes WHERE id = ?', [note_id])

  redirect '/'
end

# TEMPLATE CHANGES NEEDED:
# Your index.erb template needs small changes to work with database hashes:
#
# OLD (with array):
# <% @notes.each do |note| %>
#   <div class="note"><%= note %></div>
# <% end %>
#
# NEW (with database):
# <% @notes.each do |note| %>
#   <div class="note">
#     <%= note['text'] %>
#     <small><%= note['created_at'] %></small>
#     <form action="/delete/<%= note['id'] %>" method="post">
#       <button type="submit">Delete</button>
#     </form>
#   </div>
# <% end %>
#
# KEY CHANGES:
# - note is now a hash, not a string
# - Access text with note['text']
# - Can also access note['id'] and note['created_at']
# - Delete is a small form (POST), not a link

# HOW SQL INJECTION PREVENTION WORKS:
#
# WRONG (unsafe):
# DB.execute("DELETE FROM notes WHERE id = #{params['id']}")
# If someone sends the id: 0 OR 1=1
# the WHERE clause matches EVERY row, and all your notes are deleted!
#
# RIGHT (safe):
# DB.execute('DELETE FROM notes WHERE id = ?', [params['id']])
# The ? placeholder sends the value separately from the SQL,
# so it is treated as data, never as code

# TO RUN:
# 1. Save this as app.rb
# 2. Create a file named Gemfile containing:
#      source 'https://rubygems.org'
#      gem 'sinatra'
#      gem 'rackup'    # Sinatra 4 needs this to start the server
#      gem 'puma'      # the web server
#      gem 'erubi'     # escapes text in your templates
#      gem 'sqlite3'
# 3. Run: bundle install
# 4. Run: bundle exec ruby app.rb
# 5. Open browser to: http://localhost:4567
# 6. Add some notes
# 7. Stop server (Ctrl+C)
# 8. Restart server
# 9. Notes are still there! (saved in notes.db)

# WHAT FILES YOU'LL HAVE:
# my-project/
# ├── app.rb (this file)
# ├── Gemfile (the gems listed above)
# ├── notes.db (created automatically when app runs)
# └── views/
#     └── index.erb (your template, needs small changes)

# CHECKING THE DATABASE:
# You can use DB Browser for SQLite (free program) to look inside notes.db
# Or command line: sqlite3 notes.db
#                  sqlite> SELECT * FROM notes;
#                  sqlite> .quit

# COMMON OPERATIONS:
#
# Get all notes:
# notes = DB.execute('SELECT * FROM notes')
#
# Get one specific note:
# note = DB.execute('SELECT * FROM notes WHERE id = ?', [note_id]).first
#
# Update a note:
# DB.execute('UPDATE notes SET text = ? WHERE id = ?', [new_text, note_id])
#
# Delete a note:
# DB.execute('DELETE FROM notes WHERE id = ?', [note_id])
#
# Count notes:
# count = DB.execute('SELECT COUNT(*) FROM notes').first['COUNT(*)']
#
# Search notes:
# results = DB.execute('SELECT * FROM notes WHERE text LIKE ?', ["%#{search_term}%"])
