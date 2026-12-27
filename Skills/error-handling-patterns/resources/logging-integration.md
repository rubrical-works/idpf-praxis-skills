# Logging Integration
**Version:** v0.34.0

Integrating error handling with logging and monitoring systems. Use the project's existing logging library and its conventions; the samples here show the contract, not a library to add.

## Contents

- [Log Format](#log-format)
- [Log Levels](#log-levels)
- [Sensitive Data Handling](#sensitive-data-handling)
- [Correlation IDs](#correlation-ids)
- [Metrics and Alerts](#metrics-and-alerts)
- [Error Aggregation](#error-aggregation)

## Log Format

One structured entry per error, with the same field names on every entry:

```json
{
  "timestamp": "2024-01-15T10:30:45.123Z",
  "level": "error",
  "logger": "api.handlers",
  "message": "Request failed",
  "error": {
    "type": "ValidationError",
    "code": "VALIDATION_ERROR",
    "message": "Invalid email format"
  },
  "request": {
    "id": "req-abc-123",
    "method": "POST",
    "path": "/api/users",
    "duration_ms": 45
  },
  "user": {
    "id": "user-456"
  }
}
```

Timestamps are UTC and timezone-aware. Add the stack trace for unexpected errors only.

## Log Levels

Levels and alerting depend on the service; choose them by this rule, not from a fixed table:

- An expected client error (validation, not found, authentication, authorization, a business rule, a rate limit) is logged below error level and does not page anyone. Watch its rate, since a spike can mean abuse or a broken client.
- An unexpected error or a downstream failure is logged at error level and counts toward alerting.
- Data corruption or a failure that needs manual intervention is logged at the highest level and alerts immediately.

Alert thresholds come from the service's own baseline and objectives.

## Sensitive Data Handling

Redaction is security-critical, so it is exact:

- Redact before any serialization. A value that reaches a log string cannot be taken back.
- Match key names by pattern, not by equality, so compound names (`user_password`, `access_token`, `Set-Cookie`) are caught.
- Apply it to request bodies, headers and query parameters alike.
- Matching keys cannot find a secret inside a free-text value. Do not log free-text bodies or whole headers; log the fields that are needed.
- When the project already has a scrubber (in its logger or its error-tracking client), use it and extend its pattern list instead of adding a second one.

```python
import json
import re

SENSITIVE_KEY = re.compile(
    r'pass(word|wd)?|secret|token|api[-_]?key|authorization|cookie|credential|session|card|cvv|ssn',
    re.IGNORECASE,
)

def redact(data, pattern=SENSITIVE_KEY):
    """Return a copy of data with the value of every sensitive key replaced."""
    if isinstance(data, dict):
        return {
            key: '[REDACTED]' if pattern.search(str(key)) else redact(value, pattern)
            for key, value in data.items()
        }
    if isinstance(data, (list, tuple)):
        return [redact(item, pattern) for item in data]
    return data

def sanitize_for_log(body, max_chars=1000):
    """Redact a request body, and replace it with its size when it is too large to log."""
    if body is None:
        return None
    sanitized = redact(body)
    serialized = json.dumps(sanitized, default=str)
    if len(serialized) > max_chars:
        return {'_truncated': True, '_size': len(serialized)}
    return sanitized
```

The pattern over-matches on purpose (`card` also matches `discard`): a redacted harmless field costs little, a logged secret does not. Extend it for the project's own field names.

## Correlation IDs

- Accept the incoming `X-Request-ID` header, or generate an id when it is absent, in one middleware at the edge.
- Put that request id in every log entry for the request, in the error response body, and in the `X-Request-ID` header of outbound requests.
- Carry trace context between services in the W3C Trace Context `traceparent` header, through the tracing library's propagator (OpenTelemetry or the project's equivalent). Do not invent a trace header such as `X-Trace-ID`: it does not interoperate with standards-based tracing.
- Log the trace id the tracing library reports alongside the request id.

## Metrics and Alerts

Count errors by type and code, and alert on a rate against the service's baseline, never on a single event (data corruption excepted). Metric setup, exporters and alert rules belong to the `observability-setup` skill.

## Error Aggregation

A fingerprint groups occurrences of the same error. It must be stable across processes and restarts, so never build it with a language's built-in `hash()` of strings, which is salted per process in Python.

```python
def sentry_fingerprint(error, path=None):
    return [
        type(error).__name__,
        getattr(error, 'code', 'UNKNOWN'),
        path or 'unknown',
    ]
```

Reporting to an error tracking service, with the Sentry Python SDK 2.x as the example (`new_scope()` forks the current scope for this block; the 1.x `push_scope()` is deprecated):

```python
import sentry_sdk

def report_error(error, request_id=None, path=None, user_id=None):
    with sentry_sdk.new_scope() as scope:
        scope.set_context('request', {'id': request_id, 'path': path})
        if user_id:
            scope.set_user({'id': user_id})
        scope.set_tag('error_code', getattr(error, 'code', 'UNKNOWN'))
        scope.fingerprint = sentry_fingerprint(error, path)
        sentry_sdk.capture_exception(error)
```
