# Complete Sinatra testing example for beginners
# This shows how to test a Sinatra notes app

# test_app.rb - Save this file in your project folder

# BEFORE YOU RUN THESE TESTS: one small change in app.rb
#
# These tests add and delete notes. Your app opens notes.db when app.rb
# loads, so without this change the tests would change your REAL notes.
#
# In app.rb, change the line that opens the database from:
#   DB = SQLite3::Database.new 'notes.db'
# to:
#   DB = SQLite3::Database.new(ENV['APP_ENV'] == 'test' ? 'test_notes.db' : 'notes.db')
#
# Now the app uses test_notes.db while testing and notes.db the rest of
# the time.

# Tell Sinatra we are testing. This line must come BEFORE the app loads.
# Without it, Sinatra 4.1+ answers every test request with
# 403 "Host not permitted" and all the tests fail.
ENV['APP_ENV'] = 'test'

require 'minitest/autorun'
require 'rack/test'
require_relative 'app'  # Your app.rb file

class AppTest < Minitest::Test
  include Rack::Test::Methods

  # This method tells tests which app to test
  def app
    Sinatra::Application
  end

  # SETUP: This runs before each test
  # Empty the test database so every test starts with no notes
  # and the first note added gets id 1
  def setup
    DB.execute('DELETE FROM notes')
  end

  # TEST 1: Homepage loads
  def test_homepage_loads
    # Visit homepage
    get '/'

    # Check it worked (ok? means status 200)
    assert last_response.ok?

    # Check page contains expected text
    assert_includes last_response.body, 'Notes'
  end

  # TEST 2: Adding a note works
  def test_add_note
    # Submit form with note
    post '/add', note: 'Test note from test'

    # Should redirect (status 302)
    assert last_response.redirect?

    # Follow redirect to see result
    follow_redirect!

    # Check note appears
    assert_includes last_response.body, 'Test note from test'
  end

  # TEST 3: Empty form is handled
  def test_add_empty_note
    # Submit empty form
    post '/add', note: ''

    # Should redirect (or handle gracefully)
    assert last_response.redirect?
  end

  # TEST 4: Multiple notes work
  def test_multiple_notes
    # Add first note
    post '/add', note: 'First note'

    # Add second note
    post '/add', note: 'Second note'

    # Get homepage
    get '/'

    # Both notes should appear
    assert_includes last_response.body, 'First note'
    assert_includes last_response.body, 'Second note'
  end

  # TEST 5: Delete note works
  # The delete route is a POST route: deleting changes data, and anything
  # that changes data should use POST, never GET.
  # (Your route is: post '/delete/:id' do ... end, and the page needs a
  # small form with method="post" instead of a plain link.)
  def test_delete_note
    # Add a note first (setup emptied the table, so it gets id 1)
    post '/add', note: 'Note to delete'

    # Delete it with POST
    post '/delete/1'

    # Should redirect
    assert last_response.redirect?

    # Follow redirect
    follow_redirect!

    # Check note is gone
    refute_includes last_response.body, 'Note to delete'
  end
end

# HOW TO RUN THESE TESTS:
#
# 1. Add the test gems to your Gemfile:
#    gem 'rack-test'
#    gem 'minitest'
#
# 2. Install them:
#    bundle install
#
# 3. Run tests:
#    bundle exec ruby test_app.rb
#
# 4. Or with more details:
#    bundle exec ruby test_app.rb --verbose

# WHAT YOU'LL SEE:
#
# If all pass:
# Run options: --seed 12345
#
# # Running:
#
# .....
#
# Finished in 0.123s, 40.65 runs/s
# 5 runs, 8 assertions, 0 failures, 0 errors, 0 skips
#
# If one fails:
# # Running:
#
# ..F..
#
# Failure:
# AppTest#test_add_note [test_app.rb:25]:
# Expected response to include 'Test note'
# actual: "<html>...</html>"

# MINITEST ASSERTIONS:
#
# assert something                    # Must be truthy
# refute something                    # Must be falsy
# assert_equal expected, actual       # Must be equal
# refute_equal not_this, actual       # Must not equal
# assert_includes collection, item    # Must contain
# refute_includes collection, item    # Must not contain
# assert_nil value                    # Must be nil
# refute_nil value                    # Must not be nil
# assert_empty collection             # Must be empty
# refute_empty collection             # Must not be empty

# RACK-TEST HELPERS:
#
# get '/path'                         # Visit URL with GET
# post '/path', key: 'value'          # Submit POST data
# last_response                       # The response object
# last_response.ok?                   # Status 200?
# last_response.redirect?             # Status 3xx?
# last_response.status                # Get status code
# last_response.body                  # Get HTML response
# follow_redirect!                    # Follow a redirect
