---
name: test-writing-patterns
description: Guide experienced developers on test structure, organization, assertions, test doubles, test data and test smells. Use when the user asks how to structure or name a test, which type of test to write, which test double (stub, mock, fake, spy) fits, how to write clear assertions, or how to make an existing test suite easier to maintain.
type: educational
version: "2.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-25"
license: Complete terms in LICENSE.txt
category: testing
relevantTechStack: [jest, vitest, pytest, go, rust, rspec, testing, tdd, mocking]
defaultSkill: true
copyright: "Rubrical Works (c) 2026"
---

# Test Writing Patterns

**Match the project first.** Before recommending a structure, layout or name, read an existing test in the project and follow its conventions. The patterns below are defaults for when the project has none.

## Test Structure

| Pattern | Choose it when |
|---------|----------------|
| Arrange-Act-Assert (AAA) | The default for unit tests |
| Given-When-Then | The project writes BDD-style specs; the phases map one-to-one onto AAA |
| Four-phase (setup, exercise, verify, teardown) | The test holds a resource that must be released: files, connections, shared fixtures |

Template, worked examples and common mistakes: [resources/aaa-pattern-template.md](resources/aaa-pattern-template.md).

## Test Organization and Naming

Layout and naming are settled by the project and its framework (co-located `*.test.js`, RSpec `describe`/`it`, Go `TestXxx`). Where no convention exists, these are reasonable defaults:

- **Layout:** mirror the production tree under `tests/`, and split by test type (`unit/`, `integration/`, `e2e/`) or by feature.
- **Names:** `test_[unit]_[scenario]_[expected]`, for example `test_get_user_when_not_found_returns_null`.

Layouts per language, naming tables and fixture organization: [resources/test-organization-examples.md](resources/test-organization-examples.md).

## Choosing a Test Type

```
Logic with no I/O (calculation, validation, branching)?   → Unit test
A contract between two components, or a real dependency
  (database, queue, HTTP client)?                         → Integration test
A user path the business cannot afford to break?          → One end-to-end test for the path
```

Push each check down to the fastest type that can catch the defect: an edge case already covered by a unit test does not need an end-to-end test as well.

## Assertions

One concept per test: several assertions are fine when they verify the same behaviour, and unrelated behaviours go in separate tests. Assert on observable outcomes, not internal state, and make each assertion specific enough that its failure message names what broke.

Patterns by scenario, anti-patterns and per-framework assertion styles: [resources/assertion-patterns.md](resources/assertion-patterns.md).

## Test Doubles

```
Need to control response?          → Stub
Need to verify call made?          → Mock
Need working but simple version?   → Fake
Need real behavior + verification? → Spy
```

Use the simplest double that satisfies the test. Each type in detail, a decision matrix and anti-patterns: [resources/test-doubles-guide.md](resources/test-doubles-guide.md).

## Isolation and Test Data

- Every test runs in any order and owns its data: it creates what it needs and leaves nothing behind. For a database, use a transaction rolled back after the test, or a store reset between tests.
- Use the smallest data that exercises the behaviour, so the values that matter stand out.
- A failure must be reproducible. The values an assertion depends on are explicit, or generated from a seed that the failure reports. Generated data is the right tool for property tests (see `property-based-testing`) and for fields irrelevant to the behaviour.
- Build complex objects with a builder or factory that supplies defaults, so the test states only the fields that matter:

```
user = UserBuilder().with_role("admin").build()
```

## Coverage

Coverage shows which code no test executes; it does not show that the executed code is verified. Use it to find untested code, error paths first, and never as a target to write tests toward.

## Parameterized Tests

Use one parameterized test when:
- The same behaviour is tested with multiple inputs
- Edge cases share the same test structure
- A validation rule applies to different values
- Boundaries are tested (min, max, zero, negative, empty)

Each case runs and reports independently, so one failure does not hide the others. Syntax for Jest/Vitest, pytest and Go: [resources/parameterized-tests.md](resources/parameterized-tests.md).

To generate cases from properties instead of listing them, see the `property-based-testing` skill.

## Test Smells

| Smell | Symptom | Fix |
|-------|---------|-----|
| Test does too much | Long test with many assertions | Split into focused tests |
| Brittle tests | Break on unrelated changes | Test behaviour, not implementation details |
| Slow tests | Suite takes too long | Use test doubles, trim setup, parallelize |
| Unclear tests | Hard to see what is tested | Better name, clear AAA structure |
| Dependent tests | Fail when run in a different order | Give each test its own setup and teardown |
| Duplicate setup | Same setup in many tests | Extract fixtures, use builders |
| Assertion roulette | Several assertions with no messages; unclear which failed | Add assertion messages, or split into named tests |
| Test desert | Critical paths have no tests | Use coverage to find them; error paths and edge cases first |
| The Liar | Passes without verifying the behaviour (for example, asserts against its own setup data) | Run the check below |

**Checking for a Liar.** Editing the expected value proves nothing: a test that asserts against its own setup data fails then too. Run these steps in order:

1. Break the production behaviour the test claims to cover (return a wrong value, or revert the fix).
2. Run the test and confirm it fails, and that the failure message is about that behaviour.
3. Restore the production code and confirm the test passes.

A test that still passes at step 2 verifies nothing; rewrite its assertion against the result of the act step. The `mutation-testing` skill applies this check across a whole suite.

## Related Skills

- `tdd-red-phase`, `tdd-green-phase`, `tdd-refactor-phase` — the TDD cycle these patterns are used in
- `tdd-failure-recovery` — diagnosing why a test fails
- `property-based-testing` — generated test cases
- `mutation-testing` — measuring whether a suite detects defects
- `beginner-testing` — the introduction; this skill assumes testing experience
