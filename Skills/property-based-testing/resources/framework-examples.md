# Framework Examples
**Version:** v0.36.0

Concrete examples for popular property-based testing frameworks.

## Contents

- Python - Hypothesis: installation, basic example, custom strategies, settings, stateful testing
- JavaScript - fast-check: versions, basic example, custom arbitraries, async properties, model-based testing
- Rust - proptest: dependency, basic example, custom strategies
- Go - gopter: installation, basic example
- Summary: Framework Comparison

## Python - Hypothesis

### Installation

```bash
pip install hypothesis
```

### Basic Example

```python
from hypothesis import given, strategies as st

@given(st.integers(), st.integers())
def test_addition_commutative(a, b):
    assert a + b == b + a

@given(st.lists(st.integers()))
def test_sort_preserves_length(xs):
    assert len(sorted(xs)) == len(xs)

@given(st.lists(st.integers()))
def test_sort_idempotent(xs):
    assert sorted(sorted(xs)) == sorted(xs)
```

### Custom Strategies

```python
from hypothesis import strategies as st

# Email strategy
emails = st.from_regex(r'[a-z]+@[a-z]+\.[a-z]{2,3}', fullmatch=True)

# User strategy using builds
from dataclasses import dataclass

@dataclass
class User:
    name: str
    age: int
    email: str

users = st.builds(
    User,
    name=st.text(min_size=1, max_size=50),
    age=st.integers(min_value=0, max_value=150),
    email=emails
)

@given(users)
def test_user_serialization(user):
    assert User.from_json(user.to_json()) == user
```

### Settings and Configuration

```python
from hypothesis import given, settings, Verbosity

@given(st.lists(st.integers()))
@settings(
    max_examples=500,
    verbosity=Verbosity.verbose,
    deadline=None  # Disable slow test detection
)
def test_with_many_examples(xs):
    assert my_property(xs)
```

### Stateful Testing

```python
from hypothesis.stateful import RuleBasedStateMachine, rule, invariant

class DatabaseStateMachine(RuleBasedStateMachine):
    def __init__(self):
        super().__init__()
        self.db = Database()
        self.expected_keys = set()

    @rule(key=st.text(), value=st.integers())
    def insert(self, key, value):
        self.db.insert(key, value)
        self.expected_keys.add(key)

    @rule(key=st.text())
    def delete(self, key):
        self.db.delete(key)
        self.expected_keys.discard(key)

    @invariant()
    def keys_match(self):
        assert set(self.db.keys()) == self.expected_keys

TestDatabase = DatabaseStateMachine.TestCase
```

## JavaScript - fast-check

### Installation and Versions

```bash
npm install fast-check
```

These examples target fast-check 5.x, which ships ES modules only and needs Node.js 22.12 or later (TypeScript 5.8 or later). Jest needs Node.js 24.9 or later to `require()` it. On an older runtime, run `npm install fast-check@4`: the examples work there too, except that async predicates need `fc.asyncProperty`.

In 5.x `fc.assert` always returns a Promise, so make the test `async` and `await` it.

### Basic Example

```javascript
import * as fc from 'fast-check';

test('addition is commutative', async () => {
  await fc.assert(
    fc.property(fc.integer(), fc.integer(), (a, b) => {
      return a + b === b + a;
    })
  );
});

test('sort preserves length', async () => {
  await fc.assert(
    fc.property(fc.array(fc.integer()), (arr) => {
      // Sort a copy: sort() mutates and returns the same array
      return [...arr].sort((a, b) => a - b).length === arr.length;
    })
  );
});

test('sort is idempotent', async () => {
  await fc.assert(
    fc.property(fc.array(fc.integer()), (arr) => {
      const sorted1 = [...arr].sort((a, b) => a - b);
      const sorted2 = [...sorted1].sort((a, b) => a - b);
      return JSON.stringify(sorted1) === JSON.stringify(sorted2);
    })
  );
});
```

### Custom Arbitraries

```javascript
import * as fc from 'fast-check';

const word = fc.string({
  unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz'),
  minLength: 1
});

// Email arbitrary
const emailArb = fc
  .tuple(word, word, fc.constantFrom('com', 'org', 'net'))
  .map(([user, domain, tld]) => `${user}@${domain}.${tld}`);

// User arbitrary: map the record into the class under test.
// A bare record has no toJSON() and may have a null prototype.
const userArb = fc
  .record({
    name: fc.string({ minLength: 1, maxLength: 50 }),
    age: fc.integer({ min: 0, max: 150 }),
    email: emailArb
  })
  .map(({ name, age, email }) => new User(name, age, email));

test('user serialization roundtrip', async () => {
  await fc.assert(
    fc.property(userArb, (user) => {
      expect(User.fromJSON(user.toJSON())).toEqual(user);
    })
  );
});
```

### Async Properties

```javascript
test('async operations', async () => {
  await fc.assert(
    fc.property(fc.string(), async (input) => {  // fc.asyncProperty on 4.x
      const result = await asyncFunction(input);
      return result !== undefined;
    })
  );
});
```

### Model-Based Testing

```javascript
import * as fc from 'fast-check';

// Commands for model-based testing
class InsertCommand {
  constructor(key, value) {
    this.key = key;
    this.value = value;
  }
  check(model) { return true; }
  run(model, real) {
    model.set(this.key, this.value);
    real.insert(this.key, this.value);
  }
}

class DeleteCommand {
  constructor(key) { this.key = key; }
  check(model) { return model.has(this.key); }
  run(model, real) {
    model.delete(this.key);
    real.delete(this.key);
  }
}

test('database model', async () => {
  await fc.assert(
    fc.property(
      fc.commands([
        fc.tuple(fc.string(), fc.integer()).map(([k, v]) => new InsertCommand(k, v)),
        fc.string().map(k => new DeleteCommand(k))
      ]),
      (cmds) => {
        const model = new Map();
        const real = new Database();
        fc.modelRun(() => ({ model, real }), cmds);
      }
    )
  );
});
```

## Rust - proptest

### Dependency (Cargo.toml)

```toml
[dev-dependencies]
proptest = "1.0"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

### Basic Example

```rust
use proptest::prelude::*;

proptest! {
    #[test]
    fn addition_commutative(a: i32, b: i32) {
        prop_assert_eq!(a.wrapping_add(b), b.wrapping_add(a));
    }

    #[test]
    fn sort_idempotent(mut vec: Vec<i32>) {
        vec.sort();
        let first = vec.clone();
        vec.sort();
        prop_assert_eq!(first, vec);
    }
}
```

### Custom Strategies

```rust
use proptest::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
struct User {
    name: String,
    age: u8,
}

fn user_strategy() -> impl Strategy<Value = User> {
    (
        "[a-z]{1,20}",  // name regex
        0u8..150,       // age range
    ).prop_map(|(name, age)| User { name, age })
}

proptest! {
    #[test]
    fn user_serialization(user in user_strategy()) {
        let json = serde_json::to_string(&user).unwrap();
        let parsed: User = serde_json::from_str(&json).unwrap();
        prop_assert_eq!(user.name, parsed.name);
        prop_assert_eq!(user.age, parsed.age);
    }
}
```

## Go - gopter

### Installation

```bash
go get github.com/leanovate/gopter
```

### Basic Example

```go
package main

import (
    "testing"
    "github.com/leanovate/gopter"
    "github.com/leanovate/gopter/gen"
    "github.com/leanovate/gopter/prop"
)

func TestAdditionCommutative(t *testing.T) {
    properties := gopter.NewProperties(nil)

    properties.Property("addition is commutative", prop.ForAll(
        func(a, b int) bool {
            return a+b == b+a
        },
        gen.Int(),
        gen.Int(),
    ))

    properties.TestingRun(t)
}
```

## Summary: Framework Comparison

| Feature | Hypothesis | fast-check | proptest |
|---------|------------|------------|----------|
| Language | Python | JavaScript | Rust |
| Shrinking | Excellent | Good | Good |
| Stateful | Yes | Yes | Yes (proptest-state-machine crate; sequential only) |
| Async | Limited | Yes | No native support (`block_on` or a third-party crate) |
| Documentation | Excellent | Good | Good |

---

**See SKILL.md for complete property-based testing guidance**
