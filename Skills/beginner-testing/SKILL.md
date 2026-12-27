---
name: beginner-testing
description: Introduces test-driven development to beginners with simple Flask and Sinatra test examples and TDD concepts. Use when a beginner asks how to test their app, wants to know whether their code works, or is ready to add tests to a working Flask or Sinatra app.
type: educational
version: "1.1.1"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-26"
license: Complete terms in LICENSE.txt
category: testing
relevantTechStack: [flask, sinatra, python, ruby, tdd]
copyright: "Rubrical Works (c) 2026"
---

# Beginner Testing Introduction

This Skill introduces beginners to automated testing and Test-Driven Development (TDD) with simple, understandable examples.

## When to Use This Skill

Invoke this Skill when:
- User has working Vibe app ready to transition to Structured Phase
- User mentions "testing" or asks about "how to test"
- Evolution Point reached (user says "Ready-to-Structure")
- User has built 3-4 features and wants to add quality assurance
- User asks "How do I know if my code works?"

## Prerequisites

User should have:
- Working Flask or Sinatra app with 3-4 features
- Understanding of routes and functions
- Comfortable with basic programming concepts
- Code that works, but no tests yet

## What is Testing?

**Simple explanation for beginners:**

```
Testing means: Writing code that checks if your code works.

Without tests:
1. Make a change to code
2. Open browser
3. Click around manually
4. Hope nothing broke
5. Repeat for every change

With tests:
1. Make a change to code
2. Run tests (one command)
3. See "passed" or "failed"
4. Know immediately if something broke
5. Fix before users see the problem!
```

**Real-world analogy:**
```
Building a car without tests:
- Build the car
- Try to drive it
- If it crashes, figure out what's wrong
- Repeat

Building a car with tests:
- Build brake system
- Test brakes before driving (works)
- Build steering
- Test steering before driving (works)
- Put it all together
- Everything already tested, confident it works!
```

## What is TDD (Test-Driven Development)?

**The TDD Cycle:**

```
RED → GREEN → REFACTOR

1. RED: Write a test that fails
   (Feature doesn't exist yet, so test fails)

2. GREEN: Write just enough code to make test pass
   (Make the feature work)

3. REFACTOR: Clean up the code
   (Make it better while tests still pass)

Then repeat for next feature!
```

**Why this order seems backwards:**

```
Beginners think: Write code → Test code
TDD says: Write test → Write code

Why?
- Test defines what "working" means
- You write only code needed to pass test
- No unused code
- Test proves it works
```

## Types of Tests (Simple Version)

### 1. Unit Tests
Tests individual functions/pieces

Example: Testing `add_numbers(2, 3)` returns `5`

### 2. Route Tests (Web Apps)
Tests that web pages load correctly

Example: Visiting `/` returns status 200 (success)

### 3. Integration Tests
Tests that different parts work together

Example: Submitting form adds note to database

**For beginners: Start with route tests!** Easiest to understand.

## Your First Test (Flask)

See [resources/flask-test-example.py](resources/flask-test-example.py) for the complete example.

**Simplest possible test:**

```python
# test_app.py

def test_homepage_loads():
    """Test that homepage loads without errors."""
    from app import app

    # Create test client (fake browser)
    client = app.test_client()

    # Visit homepage
    response = client.get('/')

    # Check: Did it work?
    assert response.status_code == 200  # 200 = success
```

**What this test does:**
1. Imports your app
2. Creates a "fake browser" (test client)
3. Visits the homepage (`/`)
4. Checks if it got status code 200 (success)

**How to run** (in the project folder, with the virtual environment from setup activated, so `(venv)` shows in the prompt):
```bash
pip install pytest    # Install testing tool
pytest                # Run all tests
```

**Output if test passes:**
```
test_app.py .                                    [100%]

1 passed in 0.05s
```

Each `.` after the file name is one passing test. A failing test shows an `F` there instead.

## Your First Test (Sinatra)

See [resources/sinatra-test-example.rb](resources/sinatra-test-example.rb) for the complete example.

**Simplest possible test:**

```ruby
# test_app.rb

# Tell Sinatra we are testing. This line must come BEFORE the app loads.
ENV['APP_ENV'] = 'test'

require 'minitest/autorun'
require 'rack/test'
require_relative 'app'

class AppTest < Minitest::Test
  include Rack::Test::Methods

  def app
    Sinatra::Application
  end

  def test_homepage_loads
    # Visit homepage
    get '/'

    # Check: Did it work?
    assert last_response.ok?  # ok? means status 200
  end
end
```

**Why the `ENV['APP_ENV'] = 'test'` line?** Sinatra 4.1 and later only answers requests from hosts it trusts while in development mode. The fake browser (`rack-test`) calls itself `example.org`, which is not on that list, so without this line every test request gets status 403 ("Host not permitted") and the test fails. In test mode Sinatra accepts it.

**How to run**, in this order:

1. Add the test gems to your `Gemfile`:
   ```ruby
   gem 'rack-test'
   gem 'minitest'
   ```
2. Install them:
   ```bash
   bundle install
   ```
3. Run the tests:
   ```bash
   bundle exec ruby test_app.rb
   ```

**Output if test passes** ends with:
```
1 runs, 1 assertions, 0 failures, 0 errors, 0 skips
```

## Keep Tests Away From Your Real Data

The simplest tests above only read a page. As soon as a test adds or deletes notes, it must use its own database, or it changes the real `notes.db`.

- **Flask:** setting `app.config['TESTING'] = True` does **not** switch databases. Use the `client` fixture in [resources/flask-test-example.py](resources/flask-test-example.py): it points the app at a temporary database file before each test and removes the file afterwards.
- **Sinatra:** the app opens its database when `app.rb` loads, so the test file cannot redirect it. Make the one-line change to `app.rb` described at the top of [resources/sinatra-test-example.rb](resources/sinatra-test-example.rb) so the app opens `test_notes.db` in test mode, and use its `setup` method, which empties the table before each test.

Both give every test an empty database, so tests do not depend on each other and the first note added always has id 1.

## Common Test Assertions

**Python (pytest):** plain `assert` does everything.
```python
assert value == 5               # Must equal 5
assert value != 0               # Must not equal 0
assert b'text' in response.data # Page must contain 'text' (b'' means bytes)
assert 'text' in response.text  # Same check, using text instead of bytes
```

`response.data` is bytes, not text. Writing `'text' in response.data` without the `b` stops with a `TypeError` instead of a pass or a fail.

**Ruby (minitest):**
```ruby
assert something               # Must be truthy
assert_equal 5, value          # Must equal 5
assert_includes body, 'text'   # Must contain 'text'
refute_equal 0, value          # Must not equal 0
```

## TDD Example: Adding a Feature

**Scenario:** Add feature to delete notes

**Step 1: RED - Write failing test**

This test uses the `client` fixture from [resources/flask-test-example.py](resources/flask-test-example.py), so it runs against an empty temporary database.

```python
def test_delete_note(client):
    """Test that we can delete a note."""
    # Add a note first
    client.post('/add', data={'note': 'Test note'})

    # Try to delete it (POST, because deleting changes data)
    response = client.post('/delete/1')

    # Should redirect to homepage
    assert response.status_code == 302
```

**Run test:** It fails! (Route doesn't exist yet, so the app answers 404) RED

**Step 2: GREEN - Make test pass**
```python
@app.route('/delete/<int:note_id>', methods=['POST'])
def delete_note(note_id):
    db = get_db()
    db.execute('DELETE FROM notes WHERE id = ?', (note_id,))
    db.commit()
    return redirect('/')
```

**Run test:** It passes! GREEN

**Why POST and not GET?** A GET request should only read. Browsers, link previews and search crawlers follow GET links by themselves, so a delete link reachable by GET can erase data without anyone clicking it. Anything that changes data uses POST: a form with `method="post"` in the page, `client.post(...)` in the test (`post '/delete/1'` in Sinatra).

**Step 3: REFACTOR - Clean up**
Maybe extract database operations to functions. Tests still pass!

## Test Organization

**Good project structure:**

```
my-project/
├── app.py              # Your code
├── test_app.py         # Your tests
├── templates/
│   └── index.html
└── notes.db
```

**Test file naming:**
- Python: `test_*.py` or `*_test.py`
- Ruby: `*_test.rb` or `test_*.rb`

Pytest auto-discovers files with these names. Minitest does not search for test files when you run one with `ruby test_app.rb`; it runs only that file. Minitest 6 and later also includes a `minitest` command, and a Rake task (`Minitest::TestTask`), that look for these names inside a `test/` folder.

## Reading Test Output

Run `pytest -v` to see one line per test.

**When tests pass (Green):**
```
test_app.py::test_homepage_loads PASSED                  [ 33%]
test_app.py::test_add_note PASSED                        [ 66%]
test_app.py::test_delete_note PASSED                     [100%]

3 passed in 0.12s
```

**What this means:** All features work!

**When tests fail (Red):**
```
test_app.py::test_homepage_loads PASSED                  [ 50%]
test_app.py::test_add_note FAILED                        [100%]

FAILED test_app.py::test_add_note - assert 404 == 200
1 failed, 1 passed in 0.12s
```

**What this means:** Something broke! The test expected 200 and got 404: route not found. Above these lines pytest also prints the test's code with an arrow at the line that failed.

## What to Test

**For beginners, test:**
- Routes exist (not 404)
- Forms submit successfully
- Data saves to database
- Data displays correctly

**Don't worry yet about:**
- Edge cases
- Error handling
- Performance
- Security (except basics)

**Start simple, add complexity later!**

## Common Testing Mistakes

### 1. Not running tests
**Problem:** Write tests but forget to run them
**Solution:** Run tests after every change

### 2. Tests depend on order
**Problem:** Test 2 only passes if Test 1 runs first
**Solution:** Each test should work independently (see "Keep Tests Away From Your Real Data")

### 3. Testing too much at once
**Problem:** One giant test that checks everything
**Solution:** Small tests, one behavior each

### 4. Not testing the right thing
**Problem:** Test passes but feature is broken
**Solution:** Actually verify the important behavior

## Encouragement

```
Testing feels awkward at first - that's normal!

"Why write code to test code? Isn't that twice the work?"

Actually, it saves time:
- Catch bugs early (cheaper to fix)
- Change code without fear of breaking things
- Tests show how your code is meant to be used

After a few weeks, you'll wonder how you coded without tests!
```

## Complete Examples

- [resources/flask-test-example.py](resources/flask-test-example.py): Flask tests for forms and the database, with the test-database fixture
- [resources/sinatra-test-example.rb](resources/sinatra-test-example.rb): the same tests for Sinatra
- [resources/tdd-explained.md](resources/tdd-explained.md): the TDD cycle step by step, common patterns, what to do when a test is hard to write, and what to learn next
