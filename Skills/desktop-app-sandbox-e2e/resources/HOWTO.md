# Using desktop-app-sandbox-e2e Without IDPF Framework
How to use this skill's desktop E2E architecture in a project that does not run the IDPF framework.
## What's Included
| File | Purpose |
|------|---------|
| `SKILL.md` | The whole guide: the sandbox boundary in the app, the launch helper, fixture factories, PATH-shim CLI fakes with their Windows limit, the six authoring rules and the ESLint configuration that enforces two of them |
## Quick Start
> This is one approach. Adapt it to your project's structure.
1. Install the skill into your project (for example, by placing it in `.claude/skills/desktop-app-sandbox-e2e/`)
2. Add a rule in `.claude/rules/` or `CLAUDE.md` that references it:
```
This project is a desktop app with end-to-end tests. Before adding or changing
anything under tests/e2e/, or the app's test-mode startup code, read
.claude/skills/desktop-app-sandbox-e2e/SKILL.md and follow its five parts.
```
## Customization
- Record your project's choices next to the tables in `SKILL.md`: the names of the two switches, where the fixtures live, and which CLIs are faked.
- Change the `files` glob in the ESLint snippet if your E2E tests are not under `tests/e2e/`.
- Replace the registry example in the factory section with one for a file your own app stores.
## How IDPF Projects Use This
In IDPF projects, the skill is loaded on demand when the work touches a desktop app's E2E tests or its test-mode startup. The rule above gives any Claude Code project the same behavior.
