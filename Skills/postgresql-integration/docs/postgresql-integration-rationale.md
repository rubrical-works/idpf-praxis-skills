# postgresql-integration Rationale

Preserved prose from the original SKILL.md. SKILL.md keeps the workflow and the PostgreSQL-specific warnings; this file captures the volatile-knob extraction decisions.

## Per-language client libraries

The config splits Node and Python into separate `clientLibraries.<language>` blocks because the choice of driver and ORM is language-specific. Within each, `primary` is the recommended default; `alternatives` and `orms` are documented but not foregrounded. Adding Go, Rust, or other languages is a JSON edit.

## Why `psycopg` (3) for Python primary

Psycopg 3 is where new features land, Django recommends it, and SQLAlchemy 2.1 loads it by default. `psycopg[binary]` needs no build tools; `psycopg[c]` builds against the system libpq for production. `psycopg2` stays listed as the legacy alternative.

## SSL mode list

The full set of PostgreSQL SSL modes is recorded so the skill can answer questions accurately. `productionRecommended: "verify-full"` authenticates the server; publicly signed certificates need no CA file on libpq 16+ (`sslrootcert=system`). `require` only encrypts, so it is a fallback for when verification is impossible, not a production baseline.

## Default port and env var

`5432` and `DATABASE_URL` are PostgreSQL conventions. `DATABASE_URL` is the common convention. Heroku and DigitalOcean App Platform (for attached databases) provide it; on Render and Railway the app service must declare or reference it.

## pgbouncer

Recorded under `pooling.pgbouncer` because external pooling is a common production pattern. No variable name for the pooler URL is shared across providers, so `platformEnvVars` records each one; migrations use a direct connection.

## ORMs are documented, not opinionated

The skill lists Prisma/Sequelize/TypeORM (Node) and SQLAlchemy/Django (Python) without picking favorites. ORM choice is a project decision. The config records install commands so the skill can scaffold whichever the user picks.
