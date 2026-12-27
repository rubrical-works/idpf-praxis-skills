# Error Hierarchy Patterns
**Version:** v0.33.0

Design patterns for structuring application errors. Each tree shows a shape, not a required set of names; every class follows the base error contract in SKILL.md.

## Contents

- [Pattern 1: Domain-Based Hierarchy](#pattern-1-domain-based-hierarchy)
- [Pattern 2: HTTP-Based Hierarchy](#pattern-2-http-based-hierarchy)
- [Pattern 3: Layer-Based Hierarchy](#pattern-3-layer-based-hierarchy)
- [Pattern 4: Severity-Based Hierarchy](#pattern-4-severity-based-hierarchy)
- [Combining Patterns](#combining-patterns)
- [Optional Error Metadata](#optional-error-metadata)
- [Anti-Patterns to Avoid](#anti-patterns-to-avoid)

## Pattern 1: Domain-Based Hierarchy

Organize errors by business domain.

```
AppError
├── UserError
│   ├── UserNotFoundError
│   ├── DuplicateUserError
│   └── InvalidUserDataError
├── OrderError
│   ├── OrderNotFoundError
│   ├── OrderExpiredError
│   └── InsufficientInventoryError
├── PaymentError
│   ├── PaymentDeclinedError
│   ├── InvalidPaymentMethodError
│   └── PaymentTimeoutError
└── SystemError
    ├── DatabaseError
    └── ExternalServiceError
```

**When to use:**
- Large applications with distinct domains
- Microservices (one hierarchy per service)
- Domain-driven design projects

## Pattern 2: HTTP-Based Hierarchy

Organize errors by HTTP status code category. Each class carries its status, so the boundary handler needs no separate mapping.

```
AppError
├── ClientError (4xx)
│   ├── BadRequestError (400)
│   ├── UnauthenticatedError (401)
│   ├── ForbiddenError (403)
│   ├── NotFoundError (404)
│   └── ConflictError (409)
└── ServerError (5xx)
    ├── InternalError (500)
    ├── BadGatewayError (502)
    └── ServiceUnavailableError (503)
```

**When to use:**
- API-first applications
- RESTful services
- Simple CRUD applications

## Pattern 3: Layer-Based Hierarchy

Organize errors by application layer.

```
AppError
├── PresentationError
│   ├── InvalidRequestError
│   └── ResponseFormattingError
├── ApplicationError
│   ├── ValidationError
│   ├── AuthorizationError
│   └── BusinessRuleError
├── DomainError
│   ├── EntityNotFoundError
│   ├── InvariantViolationError
│   └── DomainRuleError
└── InfrastructureError
    ├── DatabaseError
    ├── CacheError
    └── ExternalAPIError
```

**When to use:**
- Clean architecture projects
- Hexagonal architecture
- Large enterprise applications

## Pattern 4: Severity-Based Hierarchy

Organize by error severity and required action.

```
AppError
├── RecoverableError
│   ├── RetryableError
│   │   ├── TransientError
│   │   └── RateLimitError
│   └── UserCorrectableError
│       ├── ValidationError
│       └── AuthenticationError
└── NonRecoverableError
    ├── ConfigurationError
    ├── CriticalError
    └── DataCorruptionError
```

**When to use:**
- Systems with retry logic
- Error recovery automation
- Monitoring-focused applications

The hierarchy marks an error as retryable; how many times and how long to wait is retry policy, which belongs to the `resilience-patterns` skill and to the service's own configuration.

## Combining Patterns

A large application can combine two shapes: a domain base for where the error came from and a severity marker for what to do about it, for example a `PaymentDeclinedError` that is both a `PaymentError` and user-correctable. In languages without multiple inheritance, make the second axis a field or an interface, not a second parent.

## Optional Error Metadata

Beyond the code, message, details and cause, an error type may carry fields for cross-cutting concerns. Add only the ones the project reads:

- `retryable`: whether a retry can succeed
- `status_code`: the transport status, when the hierarchy is HTTP-based
- `user_message`: the text safe to show an end user
- `should_alert`: whether an occurrence pages someone
- `documentation_url`: where the code is documented

## Anti-Patterns to Avoid

- **Flat hierarchy:** unrelated error classes with no shared base, so nothing can catch or map application errors as a group.
- **Too deep a hierarchy:** more than three or four levels (`UserEmailFormatValidationError`); carry the specifics in `details` instead of a new class.
- **Catching the base exception and discarding it:** `except Exception: pass` hides system failures. Catch the application base error where it can be handled. A catch-all for every exception is correct at one place only, the outermost boundary handler, which logs the error in full and returns a generic response.
