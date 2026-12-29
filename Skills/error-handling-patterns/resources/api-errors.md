# API Error Patterns
**Version:** v0.35.0

Best practices for API error responses.

## Contents

- [Choosing a Response Format](#choosing-a-response-format)
- [Status Mapping](#status-mapping)
- [Error Code Design](#error-code-design)
- [Validation Errors](#validation-errors)
- [Headers](#headers)
- [Rules for Specific Errors](#rules-for-specific-errors)

## Choosing a Response Format

One format per API; mixing envelopes inside one API is the failure to prevent.

1. The API already has an error contract: keep it.
2. The service follows JSON:API: use the JSON:API `errors` array.
3. A new public API with no contract: prefer Problem Details (RFC 9457).
4. An internal API that wants the least structure: the simple envelope.

### Problem Details (RFC 9457)

RFC 9457 obsoletes RFC 7807; the core members are unchanged. Served as `application/problem+json`. Extension members such as `errors` are allowed; RFC 9457's own example locates each problem with a JSON Pointer.

```json
{
  "type": "https://api.example.com/problems/validation-error",
  "title": "Your request is not valid.",
  "status": 422,
  "detail": "Two fields failed validation.",
  "instance": "/api/users/123",
  "errors": [
    { "detail": "must be a valid email address", "pointer": "#/email" },
    { "detail": "must be a positive integer", "pointer": "#/age" }
  ]
}
```

### JSON:API Style

```json
{
  "errors": [
    {
      "id": "error-123",
      "status": "400",
      "code": "VALIDATION_ERROR",
      "title": "Validation Error",
      "detail": "The 'email' field must be a valid email address",
      "source": { "pointer": "/data/attributes/email" }
    }
  ]
}
```

### Simple Envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "errors": [
        { "path": "email", "message": "Invalid format" }
      ]
    },
    "request_id": "abc-123"
  }
}
```

## Status Mapping

The mapping from error type to HTTP status is made once, at the boundary handler.

| Error type | Code | HTTP status |
|------------|------|-------------|
| ValidationError, malformed request | `VALIDATION_ERROR` | 400 |
| ValidationError, well-formed but invalid | `VALIDATION_ERROR` | 422 |
| AuthenticationError | `UNAUTHENTICATED` | 401 |
| AuthorizationError | `FORBIDDEN` | 403 |
| NotFoundError | `NOT_FOUND` | 404 |
| ConflictError (duplicate, invalid state transition) | `CONFLICT` | 409 |
| BusinessRuleError | `BUSINESS_RULE_VIOLATION` | 422 |
| RateLimitError | `RATE_LIMIT_EXCEEDED` | 429 |
| ExternalServiceError | `EXTERNAL_SERVICE_ERROR` | 502, 503 or 504 |
| Anything unexpected | `INTERNAL_ERROR` | 500 |

`AuthenticationError` and `AuthorizationError` are siblings, not parent and child: a handler that tests the parent first would return the wrong status.

### Choosing Between Similar Codes

**400 vs 422:**
- 400: syntactically invalid (malformed JSON, wrong type).
- 422 Unprocessable Content (formerly named "Unprocessable Entity"): syntactically valid, but a field value or a business rule rejects it.

**409 vs 422:**
- 409: the request conflicts with the current state of the resource (a duplicate, a state transition that is not allowed now).
- 422: the request would be rejected whatever the resource's state.

**401 vs 403:**
- 401: the caller is not identified (authentication).
- 403: the caller is identified but may not do this (authorization).

**404 vs 403:**
- 404: the resource does not exist.
- 403: the resource exists but the caller may not access it.
- Use 404 to hide the existence of security-sensitive resources.

## Error Code Design

**Error codes are a public contract.** Once a code is published, never rename it and never reuse it for a different condition; add a new code instead.

Default naming scheme, for new codes only (an existing scheme in the project wins):

- Upper snake case: `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.
- A general code first; add one level of specificity when clients need to branch on it: `AUTH_TOKEN_EXPIRED`, `PAYMENT_CARD_DECLINED`.
- Stop at one level: `USER_NOT_FOUND` is useful, `USER_PROFILE_NOT_FOUND` is too specific.

Document each code with its status, meaning and resolution:

```yaml
codes:
  - code: AUTH_TOKEN_EXPIRED
    status: 401
    title: Authentication Token Expired
    description: The provided authentication token has expired
    resolution: Request a new token using the refresh token or re-authenticate
```

## Validation Errors

Report every failing field in one response, each located by a path that also works for nested objects and arrays:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "errors": [
      { "path": "email", "code": "FORMAT_INVALID", "message": "Must be a valid email address" },
      { "path": "address.zipCode", "code": "FORMAT_INVALID", "message": "Must be a valid ZIP code" },
      { "path": "contacts[0].age", "code": "OUT_OF_RANGE", "message": "Must be between 0 and 150" }
    ]
  }
}
```

## Headers

```
X-Request-ID: abc-123     # Correlation id, echoed from the request or generated
Retry-After: 60           # Seconds to wait; the standardized field for 429 and 503
```

Rate-limit quota headers are not yet standardized:

- `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` are a widely used de facto convention whose meaning differs between vendors.
- The IETF HTTPAPI working group's `draft-ietf-httpapi-ratelimit-headers` defines unprefixed `RateLimit` and `RateLimit-Policy` fields. It is still an Internet-Draft, not an RFC.

Keep the convention an existing API already uses. For a new API, send `Retry-After` on 429 and 503, and add quota headers only when clients need them.

Do not repeat the error code or documentation link in custom headers; they are already in the body.

## Rules for Specific Errors

- **Invalid credentials:** one message for a wrong email and a wrong password ("The email or password is incorrect"). Never reveal which field was wrong.
- **Internal errors:** never expose internal details to clients. The body carries the generic code, a generic message and the request id; the exception type, message and stack trace go to the log only.

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred",
    "request_id": "abc-123"
  }
}
```

- **Localization:** the `code` is never localized. Localize `message` from `Accept-Language`, with a default-language fallback.
