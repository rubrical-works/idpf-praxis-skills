# Parameterized Tests
**Version:** v0.35.0

The same test logic run over a table of inputs, in Jest/Vitest, pytest and Go. Each case runs and reports independently.

## Jest / Vitest — `test.each`

```javascript
test.each([
  [2, 3, 5],
  [-2, -3, -5],
  [2, -3, -1],
  [0, 0, 0],
])('add(%i, %i) returns %i', (a, b, expected) => {
  expect(add(a, b)).toBe(expected);
});

// Named parameters (more readable)
test.each([
  { a: 2, b: 3, expected: 5 },
  { a: -1, b: 1, expected: 0 },
])('add($a, $b) returns $expected', ({ a, b, expected }) => {
  expect(add(a, b)).toBe(expected);
});
```

## pytest — `@pytest.mark.parametrize`

```python
import pytest

@pytest.mark.parametrize("a, b, expected", [
    (2, 3, 5),
    (-2, -3, -5),
    (2, -3, -1),
    (0, 0, 0),
])
def test_add(a, b, expected):
    assert add(a, b) == expected
```

## Go — table-driven tests

```go
func TestAdd(t *testing.T) {
    tests := []struct {
        name     string
        a, b     int
        expected int
    }{
        {"positive", 2, 3, 5},
        {"negative", -2, -3, -5},
        {"mixed", 2, -3, -1},
        {"zeros", 0, 0, 0},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            if got := add(tt.a, tt.b); got != tt.expected {
                t.Errorf("add(%d, %d) = %d, want %d", tt.a, tt.b, got, tt.expected)
            }
        })
    }
}
```
