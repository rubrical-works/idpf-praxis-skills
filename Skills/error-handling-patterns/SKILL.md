---
name: error-handling-patterns
description: Guides consistent error handling across an application, covering error hierarchy design, API error responses, and logging integration. Use when designing or refactoring error handling, standardizing API error responses, or connecting errors to logging and monitoring.
version: "2.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
type: injector
category: code-quality
relevantTechStack: [javascript, typescript, python, go, rust, java, node, error-handling]
disable-model-invocation: true
user-invocable: false
defaultSkill: true
copyright: "Rubrical Works (c) 2026"
---

# Error Handling Patterns

## Conform to the Project First

Before writing any error-handling code, read what the project already has: its error types, its API error response contract, and its logger. Conform to them. Use the samples in this skill only where the project has none. Introducing a second error base class, a second response envelope or a second logging style is the failure this skill exists to prevent.

## Error Contract

Every application error carries the same four things, whatever the language:

| Part | Rule |
|------|------|
| Code | A stable, machine-readable string (`VALIDATION_ERROR`). Clients branch on it, so a published code is never renamed or reused |
| Message | A human-readable description for developers |
| Details | Structured data about this occurrence (field, constraint, resource id) |
| Cause | The original error is preserved when one error wraps another |

The mapping from an error to a transport status (an HTTP status code, an exit code) happens once, at the boundary. Domain code raises typed errors and never names a status.

One Python rendering of the contract, as a reference shape:

```python
class AppError(Exception):
    """Base class for application errors."""

    def __init__(self, message, code='UNKNOWN_ERROR', details=None):
        super().__init__(message)
        self.message = message
        self.code = code
        self.details = details or {}

    def to_dict(self):
        return {'error': {'code': self.code, 'message': self.message, 'details': self.details}}
```

Express the contract in the target language's own error idiom; do not port the class hierarchy:

- **Python, JavaScript, TypeScript, Java:** a base error class with typed subclasses (in Java, an unchecked exception base; in TypeScript, a discriminated union is an equal alternative).
- **Go:** error values wrapped with `%w` and inspected with `errors.Is` and `errors.As`; a struct type carries the code and details.
- **Rust:** one error enum per crate or module, returned in `Result`, with `?` for propagation.

Hierarchy shapes (by domain, by HTTP status, by layer, by severity) and when each fits: [resources/hierarchy-patterns.md](resources/hierarchy-patterns.md).

## Rules That Change Behaviour

- Detect and report an error at the first point that can know about it; validate input at the boundary.
- An error never leaves data half-written: complete the operation or roll it back.
- Authentication (who the caller is) and authorization (what the caller may do) are separate error types, siblings under the base error, because they map to different statuses.

## API Error Responses

One response format per API. The format selection rule, the mapping from error type to HTTP status, error code design, validation error bodies and headers are in [resources/api-errors.md](resources/api-errors.md).

### Handler Contract

One handler at the outermost boundary turns errors into responses:

1. An application error is returned with its mapped status and its code, message and details.
2. Anything else is logged in full (type, message, stack trace, request context) and returned as a generic `500` with code `INTERNAL_ERROR` and the request id. No internal detail reaches the client.

A catch-all for every exception is correct here and only here. Two framework rules break handlers when missed:

- **Flask:** a handler registered for `Exception` also receives `werkzeug.exceptions.HTTPException`, so framework responses such as 404 and 405 become 500s. Return an `HTTPException` unchanged (or register a separate handler for it) before treating an error as unexpected.
- **Express:** error middleware is recognized by its four-argument signature `(err, req, res, next)` and must be registered after every route and other middleware. In Express 4 an error thrown in an async handler must be passed to `next(err)`; Express 5 forwards rejected promises itself.

The request id comes from the project's request-id middleware or tracing library; neither Flask nor Express provides one by default.

## User-Facing and Developer-Facing Messages

End users get plain language, what happened and what to do next, and no internals. Developers consuming the API get the code, a precise message and the details. Operators get the stack trace and request context, in logs only.

```
GOOD: "We couldn't process your payment. Please check your card details and try again."
BAD:  "PaymentGateway threw InvalidCardException at line 234"
```

Keep the two messages as separate fields when both are needed; never derive the user message from the exception text.

## Logging

Log every error once, at the boundary that handles it, as a structured entry with the error type and code, the request id, and a stack trace for unexpected errors. Never log passwords, tokens, API keys, card numbers or other personal data: redact before serializing. The log format, level selection, the redaction sample, correlation ids and error tracking are in [resources/logging-integration.md](resources/logging-integration.md).

## Testing

Tests for error handling cover:

- each error type returns its mapped status and its code;
- an unexpected error returns the generic `500` body and leaks no internal detail;
- the log entry for an error carries the error code and the request id, and no redacted field.

## Recovery

This skill defines what errors look like and how they are reported. What to do when one occurs at an integration point (retry, circuit breaker, fallback, bulkhead, timeout) belongs to the `resilience-patterns` skill.

## Reference Files

| File | Contents |
|------|----------|
| [resources/hierarchy-patterns.md](resources/hierarchy-patterns.md) | Four hierarchy shapes with when to use each, optional error metadata, anti-patterns |
| [resources/api-errors.md](resources/api-errors.md) | Response format selection, status mapping, error codes, validation errors, headers |
| [resources/logging-integration.md](resources/logging-integration.md) | Log format, log levels, redaction, correlation ids, metrics, error tracking |
| [resources/HOWTO.md](resources/HOWTO.md) | Using this skill in a project without the IDPF framework |
