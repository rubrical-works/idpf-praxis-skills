# Sinatra-Specific Errors
**Version:** v0.35.0

## Contents
- Routing Errors: `undefined method 'get' for main`, missing leading slash
- Template Errors: `undefined method ... for nil`, ERB `SyntaxError`
- Gem/Bundler Errors: `LoadError`, `Bundler::GemNotFound`
- Server Errors: required gems not found, Host not permitted (403), no auto-reload
- Static File Errors: CSS/JS not loading
- Form/Params Errors: empty `params`, `undefined method '[]' for nil`
- Session Errors: sessions not persisting

Errors that apply to both frameworks (404, template not found, a route returning nothing, address already in use) are in SKILL.md.

Ruby 3.4 and later quote names with a plain single quote and name the receiver as `main` or `nil`, as the headings below show. Older Rubies open the quote with a backtick, and Ruby 3.2 and earlier also print `main:Object` and `nil:NilClass`: ``undefined method `get' for main:Object``.

## Routing Errors

### undefined method 'get' for main
**Cause:** Forgot to require 'sinatra'

**Fix:**
```ruby
# Add at top of app.rb
require 'sinatra'
```

### Route defined without a leading slash
**Cause:** `get 'home'` never matches. Routes start with a slash: `get '/home'`.

---

## Template Errors

### undefined method '...' for nil in template
**Cause:** Using variable that wasn't set in route

**Wrong:**
```ruby
get '/' do
  erb :index  # Template uses @notes but it's not set
end
```

**Right:**
```ruby
get '/' do
  @notes = []  # Set all variables template needs
  erb :index
end
```

### SyntaxError in ERB template
**Cause:** Invalid Ruby syntax in `<% %>` tags

**Common mistakes:**
```erb
<% if user %>        <!-- Missing 'end' -->
  <p>Hello</p>

<%= user.name        <!-- Missing closing %> -->
```

**Fix:** Ensure all `<% %>` blocks are properly closed and `<% if/each %>` have matching `<% end %>`.

---

## Gem/Bundler Errors

### LoadError: cannot load such file -- sinatra
**Cause:** Sinatra gem not installed

**Fix:**
```bash
# If using Bundler:
bundle install

# Or install directly (Sinatra 4 needs rackup and a server such as puma):
gem install sinatra rackup puma
```

### Bundler::GemNotFound
**Cause:** Gem in code but not in Gemfile

**Fix:**
```ruby
# Add to Gemfile:
gem 'sinatra'
gem 'rackup'
gem 'puma'

# Then run:
bundle install
```

---

## Server Errors

### Sinatra could not start, the required gems weren't found!
**Cause:** Only the `sinatra` gem is installed. Since Sinatra 4, starting the server with `ruby app.rb` also needs the `rackup` gem and a server gem.

**Fix:**
```bash
# If using Bundler:
bundle add rackup puma

# Or install directly:
gem install rackup puma
```

### Host not permitted (403)
**Cause:** Since Sinatra 4.1, in development Sinatra answers only requests whose host is `.localhost`, `.test` or an IP address. A cloud IDE, a tunnel or a custom hostname gets a 403 response with the body `Host not permitted`.

**Fix:** list the hostname the app is reached by:
```ruby
set :host_authorization, { permitted_hosts: ['.example.dev'] }
```

A leading dot permits the domain and its subdomains. Permit only hostnames that belong to the app.

### Server not auto-reloading
**Cause:** Sinatra doesn't reload code by default

**Fix:** run the app under `rerun`, which restarts it whenever a file changes:
```bash
gem install rerun
rerun ruby app.rb
```

`rack-unreloader` is an alternative. `Sinatra::Reloader` (`require 'sinatra/reloader'` from sinatra-contrib) is deprecated; do not add it to new apps.

---

## Static File Errors

### CSS/JS files not loading
**Cause:** Files not in public/ folder

**Required structure:**
```
my-project/
├── app.rb
├── public/       ← Static files here
│   ├── style.css
│   └── script.js
└── views/
```

**In template:**
```erb
<link rel="stylesheet" href="/style.css">
```

---

## Form/Params Errors

### params is empty
**Cause:** Form method doesn't match route

**Wrong:**
```html
<form action="/add" method="post">
```
```ruby
get '/add' do  # Expects GET, form sends POST
```

**Right:**
```ruby
post '/add' do  # Matches form method
  params[:name]
end
```

### NoMethodError: undefined method '[]' for nil
**Cause:** Accessing nested params that don't exist

**Wrong:**
```ruby
params[:user][:name]  # Fails if params[:user] is nil
```

**Right:**
```ruby
params.dig(:user, :name)  # Returns nil safely
# Or:
params[:user]&.fetch(:name, '')
```

---

## Session Errors

### Sessions not persisting
**Cause:** Sessions not enabled

**Fix:**
```ruby
enable :sessions

get '/' do
  session[:user] = 'john'  # Now works
end
```
