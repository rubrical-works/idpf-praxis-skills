# Flask-Specific Errors
**Version:** v0.33.0

## Contents
- Import/Routing Errors: `BuildError`, `UndefinedError`
- Request Errors: `BadRequest: 400`
- Context Errors: working outside of application context
- Template Errors: `TemplateSyntaxError`, `'NoneType' object is not iterable`
- Static File Errors: CSS/JS not loading
- Debug Mode Errors: changes not auto-reloading
- Session Errors: the session is unavailable (secret key)
- Redirect Errors: wrong location, redirect loop

## Import/Routing Errors

### werkzeug.routing.BuildError
**Cause:** Using `url_for()` with wrong function name

**Wrong:**
```python
return redirect(url_for('homepage'))  # Function is named 'home' not 'homepage'
```

**Right:**
```python
return redirect(url_for('home'))  # Matches @app.route def home():
```

### jinja2.exceptions.UndefinedError
**Cause:** Template references variable that wasn't passed

**Wrong:**
```python
@app.route('/')
def home():
    return render_template('index.html')  # Missing 'notes' variable
```

**Fix:**
```python
return render_template('index.html', notes=notes)  # Pass all required variables
```

---

## Request Errors

### werkzeug.exceptions.BadRequest: 400
**Cause:** Accessing form data that wasn't submitted

**Wrong:**
```python
note = request.form['note']  # KeyError if 'note' not in form
```

**Right:**
```python
note = request.form.get('note', '')  # Returns empty string if missing
```

---

## Context Errors

### RuntimeError: Working outside of application context
**Cause:** Using Flask features outside a request

**Wrong:**
```python
from flask import current_app
print(current_app.config['DEBUG'])  # No active context
```

**Right:**
```python
with app.app_context():
    print(current_app.config['DEBUG'])
```

---

## Template Errors

### jinja2.exceptions.TemplateSyntaxError
**Cause:** Invalid Jinja2 syntax

**Common mistakes:**
- Missing `{% endif %}` or `{% endfor %}`
- Unclosed variable tags: `{{ var` instead of `{{ var }}`
- Using `{{ }}` for control flow instead of `{% %}`

### TypeError: 'NoneType' object is not iterable
**Cause:** Template loops over None

**Fix:**
```python
users = get_users() or []  # Default to empty list if None
return render_template('index.html', users=users)
```

---

## Static File Errors

### Static files not loading (CSS/JS)
**Cause:** Wrong path or missing static folder

**Wrong:**
```html
<link rel="stylesheet" href="style.css">
```

**Right:**
```html
<link rel="stylesheet" href="{{ url_for('static', filename='style.css') }}">
```

**Required structure:**
```
my-project/
├── app.py
├── static/       ← Must be named "static"
│   └── style.css
└── templates/
    └── index.html
```

---

## Debug Mode Errors

### Changes not auto-reloading
**Cause:** Debug mode not enabled

**Fix:** start the server with the `flask` command and `--debug`:
```bash
flask --app app run --debug
```

For an app started with `python app.py`, use `app.run(debug=True)` inside `if __name__ == "__main__":` instead.

**Note:** Never enable debug mode in production!

---

## Session Errors

### RuntimeError: The session is unavailable
**Cause:** Missing SECRET_KEY

**Fix:** generate a random key, keep it outside the code, and load it at startup.

1. Generate a key:
```bash
python -c 'import secrets; print(secrets.token_hex())'
```

2. Store it in an environment variable named `SECRET_KEY`, then read it:
```python
import os

app = Flask(__name__)
app.secret_key = os.environ["SECRET_KEY"]  # Required for sessions
```

**Note:** Never write the key in the code or commit it. Anyone who knows the key can forge session cookies.

---

## Redirect Errors

### Redirect to wrong location
**Cause:** Using string instead of url_for()

**Wrong:**
```python
return redirect('home')  # Redirects to URL "/home"
```

**Right:**
```python
return redirect(url_for('home'))  # Redirects to home() route
```

### Redirect loop
**Cause:** a route redirects to itself (or two routes redirect to each other). Point the redirect at a different route.
