# Using docker-development Without IDPF Framework
Decision patterns for Docker containerization: base-image choice and tag pinning, multi-stage layout, BuildKit cache and secret mounts, development versus production Compose files, and DevContainer wiring.
## What's Included
| File | Purpose |
|------|---------|
| `SKILL.md` | The whole guide: base image and pinning, multi-stage layout and layer ordering, BuildKit cache and secret mounts, development versus production Compose files, and DevContainer wiring with the Docker-in-Docker versus host socket choice |
## Quick Start
> This is one approach. Adapt it to your project's structure.
1. Install the skill into your project (for example, by placing it in `.claude/skills/docker-development/`)
2. Add a rule in `.claude/rules/` or `CLAUDE.md` that references it:
```
This project builds container images. Before writing or changing a Dockerfile,
a Compose file or a .devcontainer configuration, read
.claude/skills/docker-development/SKILL.md and follow its decision tables.
```
## Customization
- Record your project's choices next to the tables in `SKILL.md`: the base image and how it is pinned, the Compose file names, and whether the dev container uses Docker-in-Docker or the host socket.
- Replace the Node example in the multi-stage section with a layout for your own language, keeping the manifests-before-source order.
## How IDPF Projects Use This
In IDPF projects, the skill is loaded on demand when the work touches a Dockerfile, a Compose file or a DevContainer configuration. The rule above gives any Claude Code project the same behavior.
