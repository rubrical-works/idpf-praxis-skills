---
name: codebase-analysis
description: Analyzes existing codebases to extract structure, tech stack, architecture, features and non-functional requirements. Use when extracting a PRD or charter from existing code, or when exploring an unfamiliar or legacy codebase.
type: reference
disable-model-invocation: true
version: "1.2.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: code-quality
relevantTechStack: [javascript, typescript, python, java, go, rust, ruby, php, swift, elixir, kotlin, csharp]
defaultSkill: true
copyright: "Rubrical Works (c) 2026"
---
# Skill: codebase-analysis
**Load with:** `Assistant/Anti-Hallucination-Rules-for-PRD-Work.md` (for PRD/charter work)
**Critical:** All analysis output must be traceable to code evidence. Never invent details not supported by actual files, tests, or code patterns. Mark all inferences with confidence levels.
## When to Use
- `/create-prd extract` (PRD generation), `/charter` extraction mode, `/charter refresh`
- General exploration, **legacy code analysis**, **onboarding** to unfamiliar codebases, anti-pattern (code quality) analysis
## Analysis Capabilities
### 1. Tech Stack Detection
Detect languages, frameworks, and dependencies from project files.
**Search depth:** The tables below are evaluated against the **analyzed root only, non-recursively**. A manifest in a subdirectory is not a root detection (matches the framework-side `detectTechStack()` helper). When candidate manifests exist below the root, report them without promoting them to a detection:
```
no manifest at root; N candidate manifest(s) observed at <paths>, not analyzed
```
**Primary Sources:**
| File Pattern | Detects |
|--------------|---------|
| `package.json` | Node.js, npm deps |
| `requirements.txt`, `pyproject.toml` | Python, pip deps |
| `go.mod` | Go, modules |
| `Gemfile` | Ruby, gems |
| `pom.xml`, `build.gradle` | Java, Maven/Gradle |
| `Cargo.toml` | Rust, crates |
| `.csproj`, `packages.config` | .NET, NuGet |
| `Package.swift` | Swift, SPM |
| `composer.json` | PHP, Composer |
| `mix.exs` | Elixir, Mix |
| `pubspec.yaml` | Dart/Flutter |
| `build.gradle.kts` | JVM, Gradle (Kotlin DSL); Java or Kotlin: decide from applied plugins (`kotlin("jvm")`) or source extensions, not from the `.kts` build script |
| `build.sbt` | Scala, sbt |
**Secondary Sources:** `Dockerfile` (containerization, base images); `.github/workflows/*.yml` (CI/CD, GitHub Actions); `compose.yaml`, `compose.yml`, `docker-compose.yaml`, `docker-compose.yml` (service architecture); `*.config`, `*.yaml` (configuration patterns).
**Attribution rule:** Every named technology must cite a file that was **actually opened**. A file pattern from the tables above may be cited **only if that file was observed**. Naming a technology and attributing it to a manifest that was never read is a fabrication even when the guess happens to be right — the claim asserts an observation that did not occur. This applies the Anti-Hallucination Rule *"Only report what exists"* here; do not rely on the preamble to supply it.
**Empty result:** When no Primary Sources pattern matches at the analyzed root, the run still has a defined output. It is never "no output", and never a guess. The branch turns on whether *any* evidence was observed — "no manifest" and "no evidence" are different findings:
| Case | Output | Confidence |
|------|--------|------------|
| No manifest **and** no secondary evidence | `No stack detected - no manifest file present at the analyzed root.` Name no technology. | **None** |
| No manifest **but** real secondary evidence (source-file extensions, `Dockerfile` base image, CI workflows) | Report only the evidence actually observed, labelled **secondary**. Never attribute it to a manifest file. | The level the evidence supports — at most **Medium** |
Secondary evidence is genuine evidence, but it is not a manifest detection. `.go` files in the tree support *"Go source present (secondary: 12 `.go` files)"*. They do not support *"Go modules detected via `go.mod`"* — that sentence claims a file was read.
**Output:** Technology summary with confidence levels.
### 2. Architecture Inference
Infer system architecture from code organization and patterns.
**Directory Pattern Detection:**
| Pattern | Architecture Style |
|---------|-------------------|
| `src/`, `lib/`, `app/` | Monolith (single-tier) |
| `frontend/`, `backend/`, `api/` | Multi-tier separation |
| `services/*/`, `microservices/` | Microservices |
| `domain/`, `infrastructure/`, `application/` | Clean/Hexagonal |
| `models/`, `views/`, `controllers/` | MVC pattern |
| `components/`, `pages/`, `hooks/` | Frontend component-based |
**Directory names are weak signals.** Nearly every project has `src/`. Directory-only evidence caps at **Medium**; rate a style High only when corroborated by deploy units, independent manifests, import direction or inter-service clients.
**Layer Detection:**
| Layer | Indicators |
|-------|------------|
| Presentation | `views/`, `templates/`, `components/`, `pages/` |
| API | `routes/`, `api/`, `endpoints/`, `handlers/` |
| Business Logic | `services/`, `domain/`, `core/`, `usecases/` |
| Data Access | `repositories/`, `models/`, `db/`, `data/` |
| Infrastructure | `config/`, `infrastructure/`, `utils/` |
**Output:** Architecture style, detected layers, component relationships.
### 3. Test Parsing
Parse test files to extract feature descriptions and coverage.
**Supported Test Frameworks:**
| Framework | File Pattern | Feature Extraction |
|-----------|--------------|-------------------|
| pytest | `test_*.py`, `*_test.py` | Function names, docstrings, parametrize |
| Jest | `*.test.js`, `*.spec.js` | describe/it blocks |
| JUnit | `*Test.java`, `*Tests.java` | @Test methods, @DisplayName |
| RSpec | `*_spec.rb` | describe/context/it blocks |
| Go testing | `*_test.go` | Test* functions |
| xUnit | `*.Tests.cs` | [Fact], [Theory] methods |
**Extraction Pattern:**
```
Test File → Test Suite → Test Case → Feature Description
                                   → Expected Behavior
                                   → Edge Cases
```
**Output:** Feature list with test evidence, coverage assessment.
**Coverage assessment:** state which features have test evidence and which lack it, by test-file count. Never give a coverage percentage unless a coverage report file was opened.
**No tests found:** report `No test files found (checked: <patterns>)` at confidence **None**, and derive no feature from tests.
### 4. NFR Detection
Detect non-functional requirements from code patterns.
**Security Patterns:**
| Pattern | NFR Inference |
|---------|---------------|
| `bcrypt`, `argon2`, password hashing | Password security required |
| JWT, OAuth, session management | Authentication required |
| CORS configuration | Cross-origin access control |
| Input validation, sanitization | Input security required |
| Rate limiting middleware | Rate limiting required |
**Performance Patterns:**
| Pattern | NFR Inference |
|---------|---------------|
| Redis, Memcached usage | Caching required |
| Connection pooling | Database performance |
| Async/await, promises | Non-blocking I/O |
| CDN configuration | Content delivery |
| Load balancer config | Horizontal scaling |
**Reliability Patterns:**
| Pattern | NFR Inference |
|---------|---------------|
| Retry logic, circuit breakers | Fault tolerance |
| Error handling patterns | Error recovery |
| Transaction management | Data consistency |
**Accessibility Patterns:**
| Pattern | NFR Inference |
|---------|---------------|
| ARIA attributes (`aria-label`, `role`) | Accessibility required |
| Semantic HTML (`<nav>`, `<main>`, `<article>`) | Accessibility standards |
| Skip navigation links | Screen reader support |
| Alt text on images | Image accessibility |
| Focus management, keyboard handlers | Keyboard accessibility |
**Observability Patterns:**
| Pattern | NFR Inference |
|---------|---------------|
| OpenTelemetry, Jaeger, Zipkin | Distributed tracing |
| Prometheus metrics, StatsD | Metrics collection |
| Structured logging (JSON logs) | Log aggregation |
| Health check endpoints (`/health`, `/ready`) | Liveness/readiness probes |
| Error tracking (Sentry, Bugsnag) | Error monitoring |
**Internationalization Patterns:**
| Pattern | NFR Inference |
|---------|---------------|
| i18n/l10n libraries (`i18next`, `gettext`, `fluent`) | Multi-language support |
| Locale files (`locales/`, `translations/`) | Translation infrastructure |
| `Intl` API usage, `formatMessage` | Runtime localization |
| Right-to-left (RTL) CSS | Bidirectional text support |
| ICU message format | Pluralization/gender handling |
**Scope each NFR to what was observed.** Word it from the evidence: where the pattern appears, how many call sites, and the configured values. One cipher call supports "AES-256-GCM encryption in `crypto/vault.js`", not "sensitive data encrypted at rest". A pattern in a single location caps at **Medium**.
**Output:** NFR list with code evidence and confidence levels.
## Usage
Run whichever of the four analysis phases above the consumer needs; a full analysis runs all four. The phases are analysis steps, not CLI commands.
## Confidence Levels
All analysis output must include confidence assessment:
| Level | Meaning | Action |
|-------|---------|--------|
| **High** | Direct code evidence (test file, config value) | Use directly |
| **Medium** | Inferred from patterns (directory structure, naming) | Flag for validation |
| **Low** | Weak signals, assumptions | Require user confirmation |
| **None** | No evidence observed | Report absence explicitly; name no technology |
**Format:**
```markdown
**Feature:** User Registration
**Confidence:** High
**Evidence:**
- test_user_registration.py (15 test cases)
- POST /api/register endpoint
- User model in models/user.py
```
A zero-evidence run uses the same shape. `**Evidence:**` lists what was **checked and found absent**; never omit it (a missing block reads as oversight, not finding):
```markdown
**Tech Stack:** None detected
**Confidence:** None
**Evidence:**
- No manifest file present at the analyzed root (checked: package.json, requirements.txt,
  pyproject.toml, go.mod, Gemfile, pom.xml, build.gradle, Cargo.toml, .csproj,
  Package.swift, composer.json, mix.exs, pubspec.yaml, build.gradle.kts, build.sbt)
- No source files with a recognized language extension
- No Dockerfile, Compose file (compose.yaml, compose.yml, docker-compose.yaml,
  docker-compose.yml), or .github/workflows/*.yml
```
## Resources
- `resources/test-parsing-guide.md` - test parsing patterns
- `resources/nfr-detection-guide.md` - NFR detection by category
- `resources/tech-stack-detection.md` - tech stack detection
- `resources/architecture-inference.md` - architecture inference
## Anti-Hallucination Rules
1. **Only report what exists** - Don't invent features not found in code
2. **Cite evidence** - Every finding must reference specific files/patterns
3. **Use confidence levels** - Be honest about inference certainty
4. **Flag gaps** - Note what's missing or unclear
5. **Validate with user** - Flag Medium confidence items for validation; confirm Low confidence items with the user
