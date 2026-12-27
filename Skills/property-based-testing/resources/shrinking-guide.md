# Shrinking Guide
**Version:** v0.33.0

Understanding how property-based testing frameworks minimize failing inputs.

## Contents

- What is Shrinking?
- Why Shrinking Matters
- Shrinking Strategies: integers, strings, lists, composites
- Framework-Specific Shrinking: Hypothesis, fast-check, QuickCheck
- Custom Shrinking
- Red Flags in Counterexamples
- Shrinking Best Practices
- Common Shrinking Issues

## What is Shrinking?

Shrinking is the process of finding the smallest input that still fails a property test.

### Example

```
Property: All lists have length < 100

Test run:
  Generated: [42, -17, 88, 0, -5, 33, 91, 12, ...]  (150 elements)
  Result: FAILED

Shrinking:
  Try: [42, -17, 88, 0, -5, 33, 91, 12, ...]  (100 elements) - FAILED
  Try: [42, -17, 88, 0, -5, ...]  (50 elements) - passed
  Try: [42, -17, 88, 0, -5, 33, 91, ...]  (75 elements) - passed
  ...continues binary search...
  Try: [0, 0, 0, ...]  (100 elements) - FAILED

Minimal counterexample: [0] * 100 (or similar 100-element list)
```

## Why Shrinking Matters

### Without Shrinking

```
FAILED: test_parser
Input: {"users":[{"id":472891,"name":"xK#m2!...","email":"..."},...]}
       (500 characters of complex JSON)

Developer: "What exactly causes the failure?" 😕
```

### With Shrinking

```
FAILED: test_parser
Minimal input: {"users":[{"id":0}]}

Developer: "Ah, it fails when id is 0!" 💡
```

## Shrinking Strategies

### Integer Shrinking

**Goal:** Find smallest integer that fails

**Strategy:**
1. Try 0
2. Try values closer to 0
3. Try halving the distance to 0

```
Original: 847
Shrink attempts: 0, 423, 211, 105, 52, 26, 13, 6, 3, 1
If test fails at 3: minimal counterexample is 3
```

### String Shrinking

**Goal:** Find shortest/simplest string that fails

**Strategy:**
1. Try empty string
2. Try removing characters
3. Try simplifying characters (e.g., all 'a')

```
Original: "Hello, World!"
Attempts: "", "H", "He", "Hello", "a", "aaa"
```

### List Shrinking

**Goal:** Find shortest list with simplest elements

**Strategy:**
1. Try empty list
2. Try removing elements from end
3. Try removing elements from middle
4. Try shrinking individual elements

```
Original: [99, -5, 42, 0, 17]
Attempts: [], [99], [99, -5], [0], [0, 0], [0, 1]
```

### Composite Shrinking

For complex types, shrink each component:

```python
# Original
User(name="Alice", age=30, active=True)

# Shrink attempts
User(name="", age=30, active=True)    # shrink name
User(name="Alice", age=0, active=True) # shrink age
User(name="", age=0, active=True)      # shrink both
User(name="a", age=0, active=False)    # simplify all
```

## Framework-Specific Shrinking

### Hypothesis (Python)

```python
from hypothesis import given, strategies as st, settings

@given(st.lists(st.integers()))
@settings(max_examples=1000)  # More examples = more chances to find a failure
def test_my_property(xs):
    assert my_function(xs)

# Hypothesis automatically shrinks on failure
# Output shows minimal counterexample
```

`max_examples` bounds the search for a failure, not the shrinking of one. Hypothesis stops shrinking on its own (500 shrinks or 5 minutes). To skip shrinking altogether, leave `Phase.shrink` out:

```python
from hypothesis import Phase, settings

@settings(phases=[Phase.explicit, Phase.reuse, Phase.generate])
```

### fast-check (JavaScript)

```javascript
test('my property', async () => {
  await fc.assert(
    fc.property(fc.array(fc.integer()), (arr) => myFunction(arr)),
    { numRuns: 1000 }  // More runs = more chances to find a failure
  );
});
```

**Mapped values** shrink automatically: fast-check shrinks the source value and applies the mapper again. There is no option for passing a shrink function to `.map`.

```javascript
const customArbitrary = fc.integer().map((n) => createMyObject(n));
```

For bespoke shrinking, extend `fc.Arbitrary` and implement `generate`, `canShrinkWithoutContext` and `shrink`.

### QuickCheck (Haskell)

```haskell
-- Automatic shrinking for Arbitrary instances
instance Arbitrary MyType where
  arbitrary = ...
  shrink x = [...]  -- Define shrinking behavior
```

## Custom Shrinking

Writing a shrink function applies to QuickCheck (`shrink`) and fast-check (an `fc.Arbitrary` subclass). Consider it for domain-specific constraints, complex composite types, slow shrinking or unhelpful minimal examples.

Hypothesis has no shrink function to write: shrinking follows from how the strategy is built. Build valid values directly, so that every shrunk value is valid too, and prefer `builds`, `composite` and `map` over `filter`:

```python
valid_users = st.builds(
    User,
    name=st.text(min_size=1),
    age=st.integers(min_value=0, max_value=150),
)
```

## Red Flags in Counterexamples

**Suspiciously simple:**
```
Counterexample: 0
Counterexample: []
Counterexample: ""
```
→ Often boundary conditions not handled

**Contains special values:**
```
Counterexample: [None]
Counterexample: {"key": NaN}
```
→ Missing null/special value handling

**Exact boundary values:**
```
Counterexample: 2147483647 (MAX_INT)
Counterexample: -2147483648 (MIN_INT)
```
→ Overflow or boundary issues

## Shrinking Best Practices

### 1. Pin Good Counterexamples

The Hypothesis example database is a cache, not a regression record: entries can be dropped on an upgrade or a test change. When CI is detected the built-in `ci` profile also turns the database off (`database=None`, with `derandomize=True` and `deadline=None`). Keep a counterexample in the code:

```python
from hypothesis import example, given, strategies as st

@given(st.lists(st.integers()))
@example([0, -1])  # Counterexample from a property test run
def test_issue_42(xs):
    ...
```

### 2. Debug Shrinking

```python
# Verbose mode shows the shrinking process
@given(st.lists(st.integers()))
@settings(verbosity=Verbosity.verbose)
def test_with_shrink_details(xs):
    ...
```

## Common Shrinking Issues

### Issue: Shrinking Takes Too Long

**Cause:** Complex types with many shrink paths, or a slow test body

**Solution:**
- Use simpler generators
- Make the test body faster
- QuickCheck or fast-check: implement more efficient custom shrinking

### Issue: Counterexample Not Minimal

**Cause:** Shrinking stops at local minimum

**Solution:**
- Build the value from simpler strategies
- Use different seed
- QuickCheck or fast-check: implement a better shrink function

### Issue: Invalid Shrunk Values

**Cause:** Shrinker produces values that violate constraints

**Solution:**
- Use constrained generators that only build valid values
- In a custom shrink function, filter out invalid values

---

**See SKILL.md for complete property-based testing guidance**
