# Ruby Anti-Patterns
**Version:** v0.34.0

Common anti-patterns specific to Ruby development.

---

## Contents

- [Monkey Patching Core Classes](#monkey-patching-core-classes)
- [N+1 Queries in ActiveRecord](#n1-queries-in-activerecord)
- [Rescue Exception](#rescue-exception)
- [God Object / Fat Model](#god-object--fat-model)
- [Using `eval` / `send` for Dynamic Dispatch](#using-eval--send-for-dynamic-dispatch)
- [Resources](#resources)

---

## Monkey Patching Core Classes

**Description:** Reopening and modifying built-in Ruby classes (String, Array, Hash, etc.).

**Symptoms:**
- Unexpected behavior in unrelated code
- Gem conflicts (two gems patch the same method)
- Hard to debug — behavior changes globally
- Breaks upgrades when Ruby changes internals

**Example (Bad):**
```ruby
class String
  def to_boolean
    self == 'true'
  end
end

"true".to_boolean  # Works, but affects ALL strings everywhere
```

**Example (Good):**
```ruby
module BooleanParser
  def self.parse(value)
    value == 'true'
  end
end

BooleanParser.parse("true")
# Or use refinements (Ruby 2.0+)
```

**Detection:** `class String`, `class Array`, `class Hash` reopened outside stdlib.

---

## N+1 Queries in ActiveRecord

The general pattern is under [N+1 Query Problem](../database-anti-patterns.md#n1-query-problem). In ActiveRecord:

```ruby
# Bad: one SELECT per user
User.all.each { |user| user.posts.count }

# Good: preload, then use size. count queries again even when preloaded
User.includes(:posts).each { |user| user.posts.size }

# Or compute the counts in one query
User.left_joins(:posts)
    .select('users.*, COUNT(posts.id) AS posts_count')
    .group('users.id')
```

**Detection:** ActiveRecord queries inside `.each` blocks. Use `bullet` gem for automated detection.

---

## Rescue Exception

**Description:** Catching `Exception` instead of `StandardError`.

**Symptoms:**
- Swallows `SystemExit`, `Interrupt`, `NoMemoryError`
- Ctrl+C doesn't work
- Program can't be killed gracefully
- Memory errors silently ignored

**Example (Bad):**
```ruby
begin
  do_something
rescue Exception => e  # Catches EVERYTHING including Ctrl+C
  log(e.message)
end
```

**Example (Good):**
```ruby
begin
  do_something
rescue StandardError => e  # Only catches application errors
  log(e.message)
end

# Or just rescue without class (defaults to StandardError)
begin
  do_something
rescue => e
  log(e.message)
end
```

**Detection:** `rescue Exception` in code that isn't explicitly handling system signals.

---

## God Object / Fat Model

The general pattern and its size signals are under [God Object](../general-anti-patterns.md#god-object--god-class). In Rails, split a fat model into concerns:

```ruby
class User < ApplicationRecord
  include Authentication
  include Billable
  include Notifiable
  # Each concern in its own module, testable independently
end
```

**Detection:** Callbacks with cross-cutting effects, and unrelated concerns in one model.

---

## Using `eval` / `send` for Dynamic Dispatch

**Description:** Using `eval`, `class_eval`, or `send` when safer alternatives exist.

**Symptoms:**
- Security vulnerabilities (code injection via eval)
- Hard to trace method calls
- IDE/tooling can't follow references
- Debugging is difficult

**Example (Bad):**
```ruby
def process(action, data)
  eval("#{action}_handler(data)")  # Code injection risk!
end
```

**Example (Good):**
```ruby
HANDLERS = {
  'create' => method(:create_handler),
  'update' => method(:update_handler),
}.freeze

def process(action, data)
  handler = HANDLERS[action]
  raise ArgumentError, "Unknown action: #{action}" unless handler
  handler.call(data)
end
```

**Detection:** `eval` with string interpolation, `send` with user input, `define_method` in loops.

---

## Resources

- [Ruby Style Guide](https://rubystyle.guide/) - Community style conventions
- [Rails Style Guide](https://rails.rubystyle.guide/) - Community Rails conventions and common mistakes

---

**End of Ruby Anti-Patterns**
