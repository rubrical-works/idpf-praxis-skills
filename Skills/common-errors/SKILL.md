---
name: common-errors
description: Diagnoses and explains common beginner mistakes in Flask and Sinatra development. Use when a learner reports an error message, a crash, a stack trace, or code that is not behaving as expected in a Flask or Sinatra app.
type: educational
version: "1.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: code-quality
relevantTechStack: [flask, sinatra, python, ruby]
copyright: "Rubrical Works (c) 2026"
---

# Common Beginner Coding Errors

Known pitfalls for beginners learning Flask or Sinatra web development, with the cause and fix for each.

## How to Use This Skill

1. Get the exact error text, the file and line, and what the learner was doing.
2. Check the catalog below first, then the resource files:
   - `resources/flask-errors.md` for Flask-specific errors
   - `resources/sinatra-errors.md` for Sinatra-specific errors
   - `resources/general-errors.md` for web-beginner pitfalls in either language
3. When nothing matches, or several entries match, diagnose from the actual traceback and code. The catalog is a list of likely causes, not the only ones.
4. Teach as well as fix: explain what caused the error, explain why the fix works, have the learner confirm it worked, then give one tip for avoiding it next time.

The entries are notes for you. Phrase each explanation for this learner's editor, operating system and level. Keep commands, folder names and error strings exact.

Teach the debugging loop along the way: read the error, find the line it names, form a guess, change one thing, test again.

Tone: acknowledge what the learner worked out, treat bugs as a normal part of programming, and when an error repeats, ask them to recall the earlier fix before giving it.

## Common Errors by Category

### 1. File Management Errors

#### Error: Changes Don't Appear When Refreshing Browser

**Symptoms:** the browser shows the old version, a new route gives 404, or changed text does not change.

Check in this order:

1. **File not saved** (the most common cause). An unsaved file shows a dot (●) or asterisk (*) on its editor tab. Save with Ctrl+S (Windows/Linux) or Cmd+S (Mac), then refresh.
2. **Server not reloaded.**
   - **Sinatra** does not reload code. Stop the server with Ctrl+C and run `ruby app.rb` again, or use `rerun` (see `resources/sinatra-errors.md`).
   - **Flask** reloads only in debug mode. Start it with `flask --app app run --debug` (or `flask run --debug` when the file is `app.py`). A learner who starts with `python app.py` instead needs `app.run(debug=True)` inside `if __name__ == "__main__":`. That setting has no effect under `flask run`.
3. **Wrong file.** Confirm the file being edited is the one the server runs.
4. **Browser cache.** Hard refresh: Ctrl+Shift+R (Windows/Linux), Cmd+Shift+R (Mac).

#### Error: Template Not Found

**Error messages:**
- Flask: `TemplateNotFound: index.html`
- Sinatra: `Errno::ENOENT: No such file or directory @ rb_sysopen - views/index.erb`

**Cause:** the template file is in the wrong folder or the folder is misnamed. Fix the folder, move the files, restart the server.

**Flask** needs a folder named exactly `templates`:
```
my-project/
├── app.py
└── templates/
    └── index.html
```
Common mistakes: `template/` (missing 's'), `Templates/` (capitalized), `html/`, or `index.html` left in the project root.

**Sinatra** needs a folder named exactly `views`:
```
my-project/
├── app.rb
└── views/
    └── index.erb
```
Common mistakes: `Views/` (capitalized), `templates/`, or `index.erb` left in the project root.

### 2. Python-Specific Errors

#### Error: IndentationError

**Error messages:**
```
IndentationError: expected an indented block after function definition on line 1
IndentationError: unindent does not match any outer indentation level
```
Since Python 3.10 the first message names the statement and line that needs the indented block. Older versions print only `IndentationError: expected an indented block`.

**Cause:** Python groups code by indentation, where other languages use `{ }` braces. Usually the body of a block is not indented, tabs and spaces are mixed, or one line uses 2 spaces where the rest use 4.

**Analogy for beginners:** indentation works like an outline, where subtopics sit one level in from their topic.

**Wrong:**
```python
def my_function():
print("hello")  # ✗ Not indented
```

**Right:**
```python
def my_function():
    print("hello")  # ✓ Indented 4 spaces
```

**Fix:** use 4 spaces per level, never mix tabs and spaces, set the editor to insert 4 spaces for Tab, and turn on the editor's "Show Whitespace" option to see the mismatch.

#### Error: ModuleNotFoundError: No module named 'flask'

**Error message:**
```
ModuleNotFoundError: No module named 'flask'
```

**Cause:** the virtual environment is not activated, or Flask is not installed in it.

First establish the learner's operating system, shell and the name of their environment folder (`venv` below). Then check in this order:

1. **Is the environment active?** An active environment shows its name at the start of the prompt: `(venv) C:\Projects\my-app>`. If it is missing, activate it:

   | Shell | Command |
   |-------|---------|
   | Mac/Linux | `source venv/bin/activate` |
   | Windows cmd | `venv\Scripts\activate` |
   | Windows PowerShell | `venv\Scripts\Activate.ps1` |
   | Git Bash on Windows | `source venv/Scripts/activate` |

   If PowerShell refuses to run the script, its execution policy is blocking it; use cmd, or allow scripts for the current user.

2. **Which Python is running?** Check with `python --version` and `which python` (Mac/Linux) or `where python` (Windows). On some systems the command is `python3` or `py`.
   ```
   ✓ .../my-project/venv/Scripts/python.exe
   ✗ C:/Python3xx/python.exe  (system Python; xx is the version)
   ```
   If it is the system Python, close the terminal, reopen it in the project folder and activate again.

3. **Is Flask installed in it?** Install with `python -m pip install flask`, which installs into the interpreter in use. Verify with `python -m pip list` and look for Flask.

### 3. Ruby/Sinatra-Specific Errors

#### Error: uninitialized constant Sinatra (NameError)

**Error message:**
```
NameError: uninitialized constant Sinatra
```

**Cause:** the Sinatra gem is not installed or not loaded.

1. **Check the Gemfile.** Sinatra 4 needs a server alongside it, so the Gemfile lists three gems:
   ```ruby
   gem 'sinatra'
   gem 'rackup'
   gem 'puma'
   ```
   Run `bundle install`, then confirm with `bundle list`. Without Bundler: `gem install sinatra rackup puma`.
2. **Check the require.** The file must start with `require 'sinatra'`.
3. **Run through Bundler:** `bundle exec ruby app.rb`, not `ruby app.rb`, so the gems in the Gemfile are the ones loaded.

#### Error: Sinatra could not start, the required gems weren't found!

**Cause:** only the `sinatra` gem is installed. Since Sinatra 4, starting the server with `ruby app.rb` also needs `rackup` and a server gem.

**Fix:** `bundle add rackup puma` (or `gem install rackup puma` without Bundler), then start the app again.

### 4. Route/URL Errors

#### Error: 404 Not Found

**Symptoms:** a URL shows "Not Found", or one route works and another does not.

Check in this order:

1. **Typo or case.** Compare the URL in the browser with the route in the code. Routes are case-sensitive: `/About` ≠ `/about`.
2. **Route not defined.** The URL has no matching route. Add one:
   ```python
   @app.route('/about')
   def about():
       return "About page"
   ```
   ```ruby
   get '/about' do
     "About page"
   end
   ```
3. **Wrong HTTP method** (common with forms). A form that sends POST to a GET-only route gets `405 Method Not Allowed` in Flask and a 404 in Sinatra.
   - Flask: `@app.route('/add', methods=['GET', 'POST'])`
   - Sinatra: define a `post '/add' do ... end` block; `get` and `post` are separate routes.

### 5. Server Errors

#### Error: Address Already in Use

**Error messages:**
- Flask on Linux: `OSError: [Errno 98] Address already in use`
- Flask on macOS: `OSError: [Errno 48] Address already in use`
- Flask on Windows: `OSError: [WinError 10013] An attempt was made to access a socket in a way forbidden by its access permissions`
- Sinatra: `Address already in use - bind(2)`

**Cause:** another program already holds the port (5000 for Flask, 4567 for Sinatra). Only one program can listen on a port at a time, like one occupant per door.

Work through these in order. Use the app's own port in the commands.

1. **The learner's own server is still running.** Look for another terminal running it and press Ctrl+C there.

2. **macOS: AirPlay Receiver holds port 5000.** On macOS Monterey and later the system uses port 5000, so the error appears with no other server running. Killing that process does not help because macOS restarts it. Either turn off "AirPlay Receiver" in System Settings, or change port (step 4).

3. **A leftover process holds the port.** Follow this sequence exactly, and kill only a process confirmed to be the learner's own server:

   **Mac/Linux:**
   ```bash
   lsof -i :5000        # the COMMAND column names the process
   kill <PID>           # only if COMMAND is the learner's python or ruby
   ```

   **Windows:**
   ```bash
   netstat -ano | findstr :5000        # the last column is the PID
   tasklist /FI "PID eq <PID>"         # shows the process name
   taskkill /PID <PID>                 # only if it is the learner's python or ruby
   ```
   Add `/F` to `taskkill` only if the process does not exit. If the process is anything else, leave it and change port.

4. **Use a different port.**
   - Flask: `flask run --port 5001`, or `app.run(debug=True, port=5001)` for an app started with `python app.py`
   - Sinatra: `set :port, 4568`

### 6. Function/Route Errors

#### Error: Nothing Returned from Route

**Symptoms:**
- Flask: a 500 error page with `TypeError: The view function for 'home' did not return a valid response. The function either returned None or ended without a return statement.`
- Sinatra: a blank page. A block that ends in `nil` sends an empty response and raises no error.

**Cause:** the route function does not return anything. A route must return what the browser should receive: an HTML string, a rendered template, a redirect or JSON.

**Flask - Wrong:**
```python
@app.route('/')
def home():
    notes = get_notes()
    # No return
```

**Flask - Right:**
```python
@app.route('/')
def home():
    notes = get_notes()
    return render_template('index.html', notes=notes)
```

**Sinatra - Wrong:**
```ruby
get '/' do
  @notes = get_notes
  # The block's last value is nil
end
```

**Sinatra - Right:**
```ruby
get '/' do
  @notes = get_notes
  erb :index
end
```
