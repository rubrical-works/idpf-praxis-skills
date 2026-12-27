---
name: astro-development
description: Provides architectural decision patterns for the Astro web framework, covering Islands hydration, Content Collections, multi-framework integration, rendering modes and deployment adapters. Use when choosing a hydration directive, designing a collection schema, mixing UI frameworks, or selecting a rendering mode or adapter in an Astro project.
type: reference
disable-model-invocation: true
version: "1.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [astro, javascript, typescript, react, vue, svelte]
copyright: "Rubrical Works (c) 2026"
---
# Astro Development
Architectural decision-making patterns for Astro, focusing on when and why to use specific features rather than basic setup.
## When to Use
Invoke this Skill when:
- Deciding which hydration directive to use for interactive components
- Designing Content Collection schemas with type-safe frontmatter
- Mixing multiple UI frameworks (React, Vue, Svelte) in a single project
- Choosing between static and server output, or rendering single routes on demand
- Selecting deployment adapters for hosting platforms
- Optimizing performance with zero-JS defaults, image optimization, or View Transitions
## Version Applicability
- **Target:** Astro v7.x (the APIs shown need v6 or later; not applicable to v4 or earlier)
- **Runtime:** Node.js 22.23.4+ and npm (or pnpm/yarn), per [Astro's install guide](https://docs.astro.build/en/install-and-setup/)
- **Last verified:** 2026-12-24
- **Maintenance:** Major Astro version upgrades (e.g., v7 to v8) should trigger a content review pass
## Quick Reference
| Decision | Guide | Resource |
|----------|-------|----------|
| Which hydration directive for this component? | Match loading priority to UX impact | [islands-architecture.md](resources/islands-architecture.md) |
| How to structure content with type safety? | Schema-first design with Zod validation | [content-collections.md](resources/content-collections.md) |
| Can I mix React and Svelte components? | Yes, with isolated integration configs | [integration-and-deployment.md](resources/integration-and-deployment.md) |
| Static or server output? | Default static; render single routes on demand | [integration-and-deployment.md](resources/integration-and-deployment.md) |
| Which deployment adapter? | Match to hosting platform | [integration-and-deployment.md](resources/integration-and-deployment.md) |
| Using this skill outside an IDPF project? | Install it and point a rule at it | [HOWTO.md](resources/HOWTO.md) |
## Core Concept: Islands Architecture
Astro renders static HTML by default. Interactive components are isolated "islands" that hydrate independently; most pages ship zero client-side JavaScript.
**Question per interactive component:** *when* should the browser load its JavaScript?
| Directive | Loads When | Use For |
|-----------|-----------|---------|
| `client:load` | Immediately on page load | Critical interactive elements (buy buttons, navigation) |
| `client:idle` | After page load, when browser is idle | Non-critical interactivity (comments, chat widgets) |
| `client:visible` | When component scrolls into viewport | Below-fold content (carousels, accordions) |
| `client:media` | When CSS media query matches | Responsive-only features (mobile menu) |
| `client:only` | Immediately, client-render only (no SSR) | Components that cannot server-render (canvas, WebGL) |
| No directive | Never (static HTML only) | Content that doesn't need interactivity |
**Default to no directive.** Only add `client:*` when the component needs browser interactivity. See [islands-architecture.md](resources/islands-architecture.md) for the selection rules and each directive's options.
## Core Concept: Content Collections
Content Collections organize related content with schema validation and TypeScript type safety. Define build-time collections in `src/content.config.ts`, each with a loader (required) and a Zod schema (`z` from `astro/zod`). Data that must be fresh on every request goes in a live collection in `src/live.config.ts`.
**Key APIs:**
- `getCollection('blog')` — query all entries with full type inference
- `getEntry('blog', 'my-post')` — fetch single entry by ID
- `render()` — transform Markdown/MDX content to HTML
- `reference('authors')` — type-safe cross-collection references
- `getLiveCollection()` / `getLiveEntry()` — query a live collection at request time
See [content-collections.md](resources/content-collections.md) for schema design patterns and querying strategies.
## Core Concept: Rendering Modes
Astro has two output modes. `output: 'hybrid'` was removed in Astro 5 and now fails config validation.
| Mode | Default | Server Required | Best For |
|------|---------|-----------------|----------|
| Static | Yes | No; an adapter only for routes rendered on demand | Blogs, docs, marketing sites, and mostly static sites with a few dynamic routes |
| Server (`output: 'server'`) | — | Yes (adapter) | Apps with auth, real-time data, personalization on most routes |
**Start static.** With an adapter installed, opt individual routes into on-demand rendering with `export const prerender = false` rather than switching the entire site to server mode. See [integration-and-deployment.md](resources/integration-and-deployment.md) for rendering mode selection and adapter guidance.
