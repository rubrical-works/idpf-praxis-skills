# Complete Flask testing example for beginners
# This shows how to test a Flask notes app

# test_app.py - Save this file in your project folder

import os
import tempfile

import pytest

import app as notes_app       # the app.py file itself (a "module")
from app import app, init_db  # the Flask app and its setup function inside it

# SETUP: This runs before each test
@pytest.fixture
def client(monkeypatch):
    """
    Create a test client for our Flask app.
    This is like a fake browser that can visit routes.

    Every test gets its own empty, temporary database, so tests
    never touch your real notes.db and never depend on each other.
    """
    # Make an empty temporary file to hold the test database
    db_fd, db_path = tempfile.mkstemp()

    # Point the app at that file instead of notes.db.
    # TESTING = True does NOT do this for you!
    # monkeypatch changes a value for one test and puts it back afterwards.
    monkeypatch.setattr(notes_app, 'DATABASE', db_path)  # app.py has: DATABASE = 'notes.db'
    app.config['DATABASE'] = db_path  # for apps that read app.config['DATABASE'] instead
    # A code checker called Semgrep asks about the next line. It is fine here,
    # because this file only runs tests. The comment below tells it so.
    # nosemgrep: avoid_hardcoded_config_TESTING -- this is a test file, so test mode is wanted
    app.config['TESTING'] = True      # test mode: errors show up in the test

    # Create the notes table in the temporary database
    with app.app_context():
        init_db()

    # Create test client
    with app.test_client() as client:
        yield client  # Tests run here

    # Cleanup happens after yield: close and delete the temporary file
    os.close(db_fd)
    os.unlink(db_path)

# TEST 1: Homepage loads
def test_homepage_loads(client):
    """
    Test: Can we visit the homepage without errors?

    What this checks:
    - Route exists (not 404)
    - Returns HTML page (status 200)
    - Contains expected text
    """
    # Visit homepage
    response = client.get('/')

    # Check status code (200 = success)
    assert response.status_code == 200

    # Check page contains expected text
    assert b'Notes' in response.data  # b'' means bytes

# TEST 2: Adding a note works
def test_add_note(client):
    """
    Test: Can we add a note through the form?

    What this checks:
    - POST to /add works
    - Redirects back to homepage (status 302)
    - Note appears on homepage
    """
    # Submit form with note
    response = client.post('/add', data={
        'note': 'Test note from test'
    }, follow_redirects=True)  # Follow redirect to see final page

    # Check it worked
    assert response.status_code == 200

    # Check note appears on page
    assert b'Test note from test' in response.data

# TEST 3: Empty form is handled
def test_add_empty_note(client):
    """
    Test: What happens if form is submitted empty?

    This is "edge case" testing.
    """
    # Submit empty form
    response = client.post('/add', data={
        'note': ''
    }, follow_redirects=True)

    # Should still work (or handle gracefully)
    assert response.status_code == 200

# TEST 4: Multiple notes work
def test_multiple_notes(client):
    """
    Test: Can we add multiple notes?
    """
    # Add first note
    client.post('/add', data={'note': 'First note'})

    # Add second note
    client.post('/add', data={'note': 'Second note'})

    # Get homepage
    response = client.get('/')

    # Both notes should appear
    assert b'First note' in response.data
    assert b'Second note' in response.data

# TEST 5: Delete note works (if you have delete route)
def test_delete_note(client):
    """
    Test: Can we delete a note?

    The delete route is a POST route: deleting changes data, and
    anything that changes data should use POST, never GET.
    (Your route needs methods=['POST'], and the page needs a small
    form with method="post" instead of a plain link.)
    """
    # Add a note first. The database starts empty for every test,
    # so this note gets id 1.
    client.post('/add', data={'note': 'Note to delete'})

    # Delete it with POST (assuming you have /delete/<id> route)
    response = client.post('/delete/1', follow_redirects=True)

    # Check it's gone
    assert b'Note to delete' not in response.data

# HOW TO RUN THESE TESTS:
#
# 1. Install pytest (with your virtual environment activated):
#    pip install pytest
#
# 2. Run all tests:
#    pytest
#
# 3. Run with more details:
#    pytest -v
#
# 4. Run specific test:
#    pytest test_app.py::test_homepage_loads
#
# 5. See print statements:
#    pytest -s

# WHAT YOU'LL SEE:
#
# If all pass (pytest):
# test_app.py .....                                        [100%]
#
# 5 passed in 0.25s
#
# Each dot is one passing test. With more details (pytest -v):
# test_app.py::test_homepage_loads PASSED                  [ 20%]
# test_app.py::test_add_note PASSED                        [ 40%]
# test_app.py::test_add_empty_note PASSED                  [ 60%]
# test_app.py::test_multiple_notes PASSED                  [ 80%]
# test_app.py::test_delete_note PASSED                     [100%]
#
# 5 passed in 0.25s
#
# If one fails (pytest):
# test_app.py .F...                                        [100%]
#
# [Shows the test's code, with an arrow at the line that failed]
#
# FAILED test_app.py::test_add_note - assert 404 == 200
# 1 failed, 4 passed in 0.25s

# COMMON PATTERNS:
#
# Test GET route:
# response = client.get('/about')
# assert response.status_code == 200
#
# Test POST with data:
# response = client.post('/add', data={'key': 'value'})
#
# Follow redirects to see final page:
# response = client.get('/', follow_redirects=True)
#
# Check response contains text:
# assert b'text' in response.data
#
# Check response is JSON:
# data = response.get_json()
# assert data['key'] == 'value'
