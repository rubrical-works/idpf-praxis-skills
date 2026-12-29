# IDPF Praxis Skills

[![Skill CI](https://github.com/rubrical-works/idpf-praxis-skills/actions/workflows/skill-ci.yml/badge.svg)](https://github.com/rubrical-works/idpf-praxis-skills/actions/workflows/skill-ci.yml)
[![CodeQL](https://github.com/rubrical-works/idpf-praxis-skills/actions/workflows/codeql.yml/badge.svg)](https://github.com/rubrical-works/idpf-praxis-skills/actions/workflows/codeql.yml)
[![Latest Release](https://img.shields.io/github/v/release/rubrical-works/idpf-praxis-skills)](https://github.com/rubrical-works/idpf-praxis-skills/releases/latest)
[![Skills](https://img.shields.io/badge/skills-65-blue)](https://github.com/rubrical-works/idpf-praxis-skills#available-skills)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

Ready-to-use skills for [Claude Code](https://claude.ai/code). Browse skill documentation below, then install what you need.

## How to Install

### Via Praxis Hub Manager

If you use Praxis Hub Manager, skills are installed and updated automatically as part of your project setup.

### Direct Download

1. Download the `.zip` package from [Skills/Packaged/](Skills/Packaged/) or the [Releases](https://github.com/rubrical-works/idpf-praxis-skills/releases) page
2. Extract into your project's `.claude/skills/` directory:
   ```
   .claude/skills/skill-name/
     SKILL.md
     LICENSE.txt
     resources/       (if applicable)
   ```
3. Restart your Claude Code session

**File dates.** Every file in a package carries the same date: the time of the last commit to that skill's `SKILL.md`. Build-time minimization does not change it. Packages built from unchanged sources are byte-identical, so a package's checksum changes only when its content does. Zip dates have no timezone; they are written in UTC, so extracted files may show a time offset from your local clock by your UTC offset.

### Browse First, Then Download

Each skill directory in [Skills/](Skills/) contains the full documentation. Click any skill link below to read its `SKILL.md` and resources before installing.

## Skill Types

| Type | How It Works | You Invoke It? |
|------|-------------|----------------|
| **Injector** | Carries structured config that framework commands read at runtime | No — automatic |
| **Invokable** | Guided workflow you trigger as a slash command | Yes — via `/skill-name` |
| **Reference** | Domain knowledge loaded when explicitly needed | On demand |
| **Educational** | Teaching material Claude provides in learning contexts | Automatic when relevant |

## Available Skills

### Injector Skills (4)

These require the [IDPF Praxis framework](https://github.com/rubrical-works/idpf-praxis-dev). Framework commands read their config at runtime. Each includes a `resources/HOWTO.md` explaining how to use the skill without the framework.

| Skill | Category | Description |
|-------|----------|-------------|
| [tdd-process](Skills/tdd-process/) | Testing | TDD phase enforcement checklists (RED/GREEN/REFACTOR + failure recovery) |
| [anti-pattern-analysis](Skills/anti-pattern-analysis/) | Code Quality | Anti-pattern detection checklist |
| [error-handling-patterns](Skills/error-handling-patterns/) | Development | Error handling hierarchy and API error responses |
| [diff-review](Skills/diff-review/) | Code Quality | Per-diff code review contract: criteria, count-first read budget and a single-verdict JSON findings document for merge gates |

### Invokable Skills (33)

Interactive guided workflows. Install and use as slash commands.

| Skill | Category | Description |
|-------|----------|-------------|
| [code-path-discovery](Skills/code-path-discovery/) | Analysis | Scan TypeScript/JavaScript source files for behavioral paths and return candidates |
| [debate-prism](Skills/debate-prism/) | Analysis | Adversarial for/against/judge analyst for contested business, marketing, financial claims &mdash; [real-run case study](Docs/case-studies/debate-prism/enterprise-saas-mid-cap-buyback-vs-ai-reinvest-2026.md) |
| [digitalocean-app-setup](Skills/digitalocean-app-setup/) | Platforms & Frameworks | Configure automated preview, staging, and production deployments with DigitalOcean App Platform |
| [electron-error-capture](Skills/electron-error-capture/) | Testing | Headed Playwright capture session for Electron — records page errors, console errors, renderer crashes and main-process stderr while you drive the app by hand, then writes a report with screenshots |
| [engage-apothecary](Skills/engage-apothecary/) | Clinical Education | Strictly educational clinical reasoning explorer with Bayesian pre/post-test reasoning. Not for point-of-care use &mdash; [real-run case study](Docs/case-studies/engage-apothecary/dvt-differential-young-adult-post-flight.md) |
| [engage-chorus](Skills/engage-chorus/) | Analysis | Multi-stakeholder negotiation/mediation. N-party-steel-man with mediator output schema &mdash; [real-run case study](Docs/case-studies/engage-chorus/engineering-budget-reallocation-four-vp-mediation.md) |
| [engage-codex](Skills/engage-codex/) | Narrative | Artefact-first narrative exploration for screenplay, short-story, novel-chapter, episodic-TV, game &mdash; [real-run case study](Docs/case-studies/engage-codex/forensic-accountant-mountain-town-act-i.md) |
| [engage-crucible](Skills/engage-crucible/) | Analysis | Scientific-research/hypothesis-generation with Bayesian prior-update and falsification gates &mdash; [real-run case study](Docs/case-studies/engage-crucible/llm-inference-cost-plateau-2025-2026.md) |
| [engage-exocortex](Skills/engage-exocortex/) | Analysis | JSON-driven parallel solution explorer for code/algorithm/architecture problems &mdash; [real-run case study](Docs/case-studies/engage-exocortex/ann-search-100m-embeddings-64gb-budget.md) |
| [engage-forge](Skills/engage-forge/) | Design | Artefact-first parallel design exploration for product and UX problems with audit + critique gates &mdash; [real-run case study](Docs/case-studies/engage-forge/devtool-observability-first-session-onboarding.md) |
| [engage-lexicon](Skills/engage-lexicon/) | Analysis | Adversarial for/against/judge analyst for contested legal, policy, compliance claims &mdash; [real-run case study](Docs/case-studies/engage-lexicon/saas-click-through-arbitration-california-mcgill-2026.md) |
| [engage-prism](Skills/engage-prism/) | Analysis | JSON-driven parallel analyst for business/marketing/finance questions with citation-first contract &mdash; [real-run case study](Docs/case-studies/engage-prism/b2b-saas-ai-features-make-vs-buy-2026.md) |
| [flask-setup](Skills/flask-setup/) | Platforms & Frameworks | Python Flask development environment scaffolding for beginners |
| [godot-mobile-setup](Skills/godot-mobile-setup/) | DevOps | Guided host setup for Godot mobile games: the GDScript or C# editor build, matching export templates, and for Android the JDK, SDK, build tools, NDK and editor export paths, under a tool root you choose, with per-step consent and a headless verification |
| [i18n-setup](Skills/i18n-setup/) | Platforms & Frameworks | Internationalization infrastructure scaffolding with locale/string extraction |
| [install-go](Skills/install-go/) | DevOps | Safe, guided Go toolchain and golangci-lint installer with dry-run default and responsibility gate |
| [install-node](Skills/install-node/) | DevOps | Safe, guided Node.js installer with dry-run default and responsibility gate |
| [install-obsidian](Skills/install-obsidian/) | DevOps | Installs, updates or uninstalls the Obsidian note-taking app on Windows, macOS and Linux, with dry-run default and responsibility gate |
| [install-rust](Skills/install-rust/) | DevOps | Safe, guided Rust toolchain installer (rustup) with dry-run default and responsibility gate |
| [json-validator](Skills/json-validator/) | Analysis | Validate JSON files against companion JSON Schema definitions |
| [mermaid-cli-setup](Skills/mermaid-cli-setup/) | DevOps | Safe, guided installer for the Mermaid CLI (mmdc) and its headless Chromium: detects an existing install, dry-run by default, two confirmation gates before --apply, verified by rendering a sample diagram to SVG |
| [mermaid-uml](Skills/mermaid-uml/) | Documentation | Draw UML diagrams as Mermaid on request: a Markdown file that renders on GitHub plus a companion HTML page for any browser, with approximations named and unsupported types declined |
| [mobile-emulator-setup](Skills/mobile-emulator-setup/) | DevOps | Guided Android emulator setup (emulator, system image, AVD kept under a tool root you choose, hardware acceleration in an admin phase, headless boot check) plus an iOS Simulator check on macOS |
| [playwright-explorer](Skills/playwright-explorer/) | Testing | Interactive browser exploration using Playwright with natural-language interaction |
| [playwright-setup](Skills/playwright-setup/) | Testing | Playwright installation verification and troubleshooting |
| [postgresql-integration](Skills/postgresql-integration/) | Database | PostgreSQL setup, connection configuration, query patterns |
| [react-native-android-setup](Skills/react-native-android-setup/) | DevOps | Guided host toolchain setup for React Native + Android + Maestro (JDK 17, Android SDK/emulators, env vars, OS settings) with per-step consent, a responsibility gate, and a reboot-surviving admin phase |
| [railway-project-setup](Skills/railway-project-setup/) | Platforms & Frameworks | Automated preview/staging/production deployments with Railway |
| [render-project-setup](Skills/render-project-setup/) | Platforms & Frameworks | Automated preview/staging/production deployments with Render |
| [sinatra-setup](Skills/sinatra-setup/) | Platforms & Frameworks | Ruby Sinatra development environment scaffolding for beginners |
| [spar-exocortex](Skills/spar-exocortex/) | Analysis | Adversarial propose-attack-measure analyst for algorithmic problems with execution-backed validation &mdash; [real-run case study](Docs/case-studies/spar-exocortex/streaming-log-dedup-512mb-budget.md) |
| [sqlite-integration](Skills/sqlite-integration/) | Database | SQLite database integration with beginner-friendly code examples |
| [vercel-project-setup](Skills/vercel-project-setup/) | Platforms & Frameworks | Automated preview/staging/production deployments with Vercel |

### Reference Skills (21)

Domain knowledge loaded on demand during relevant work.

| Skill | Category | Description |
|-------|----------|-------------|
| [drawio-generation](Skills/drawio-generation/) | Documentation | Diagram styles and structure |
| [electron-cross-build](Skills/electron-cross-build/) | Platform | Cross-compile Electron apps from Linux to Windows |
| [electron-development](Skills/electron-development/) | Platform | Electron app development with Vite, Playwright, and per-OS notes for Windows, macOS and Linux hosts |
| [test-scaffold](Skills/test-scaffold/) | Testing | Domain-specific test patterns |
| [api-versioning](Skills/api-versioning/) | API | Compatibility and deprecation workflows |
| [astro-development](Skills/astro-development/) | Web | Islands architecture and content collections |
| [migration-patterns](Skills/migration-patterns/) | Database | Versioning and zero-downtime patterns |
| [resilience-patterns](Skills/resilience-patterns/) | Reliability | Circuit breaker and fallback patterns |
| [mutation-testing](Skills/mutation-testing/) | Testing | Mutation testing strategies |
| [ci-cd-pipeline-design](Skills/ci-cd-pipeline-design/) | DevOps | CI/CD pipeline patterns |
| [tdd-red-phase](Skills/tdd-red-phase/) | Testing | Deep TDD RED phase guidance |
| [tdd-green-phase](Skills/tdd-green-phase/) | Testing | Deep TDD GREEN phase guidance |
| [tdd-refactor-phase](Skills/tdd-refactor-phase/) | Testing | Deep TDD REFACTOR phase guidance |
| [tdd-refactor-coverage-audit](Skills/tdd-refactor-coverage-audit/) | Testing | JSON-driven test coverage audit for new source files (advisory). Default skill for IDPF projects. |
| [tdd-failure-recovery](Skills/tdd-failure-recovery/) | Testing | TDD failure diagnosis and recovery |
| [bdd-writing](Skills/bdd-writing/) | Testing | Gherkin syntax and step definitions |
| [codebase-analysis](Skills/codebase-analysis/) | Analysis | Codebase detection mappings |
| [command-spec-audit](Skills/command-spec-audit/) | Framework | Command spec audit criteria |
| [responsibility-gate](Skills/responsibility-gate/) | Shared Pattern | Reusable responsibility-acknowledgement gate contract for install-capable skills |
| [docker-development](Skills/docker-development/) | DevOps | Dockerfile, Compose and DevContainer decision patterns |
| [desktop-app-sandbox-e2e](Skills/desktop-app-sandbox-e2e/) | Testing | End-to-end testing of a desktop app against its packaged binary |

### Educational Skills (7)

Teaching material Claude provides when it detects a learning context.

| Skill | Category | Description |
|-------|----------|-------------|
| [common-errors](Skills/common-errors/) | Web | Flask/Sinatra beginner mistake explanations |
| [beginner-testing](Skills/beginner-testing/) | Testing | TDD concepts for newcomers |
| [test-writing-patterns](Skills/test-writing-patterns/) | Testing | Test structure and smell identification |
| [seo-optimization](Skills/seo-optimization/) | Web | Content and technical SEO |
| [privacy-compliance](Skills/privacy-compliance/) | Compliance | Regulatory and consent management |
| [observability-setup](Skills/observability-setup/) | Infrastructure | Logging and monitoring concepts |
| [property-based-testing](Skills/property-based-testing/) | Testing | Property-based testing concepts |

## Compatibility

All skills work with Claude Code. Injector skills are designed for the IDPF Praxis framework (>= 0.60.0), where commands consume their JSON automatically — but any Claude Code project can use them by wiring up a rule that reads the JSON. Each injector skill includes a `resources/HOWTO.md` with instructions. Check individual skill frontmatter for specific version requirements.

## License

Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for the full text.

Individual skills may include additional license terms in their `LICENSE.txt` files.
