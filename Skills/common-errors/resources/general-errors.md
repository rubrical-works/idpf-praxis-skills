# General Web-Beginner Errors
**Version:** v0.35.0

Pitfalls that are not specific to Flask or Sinatra but catch beginners building their first web app.

## Form Input Is Always a String

**Symptom:** a comparison that looks right is always false.

```python
user_input = request.form.get('count')  # "5", a string
if user_input == 5:                     # never true
```

**Fix:** convert before comparing or doing arithmetic: `int(user_input)` in Python, `params[:count].to_i` in Ruby.

## Missing Index or Key: Python Raises, Ruby Returns nil

| Access | Python | Ruby |
|--------|--------|------|
| List index that does not exist | `IndexError: list index out of range` | returns `nil` |
| Dictionary/hash key that does not exist | `KeyError` | returns `nil` |

In Ruby the mistake shows up later, as a `NoMethodError` on `nil`, so trace back to where the `nil` came from.

**Safe access:** `my_dict.get('key', 'default')` in Python; `hash.fetch(:key, 'default')` in Ruby.
