---
name: docker-development
description: Provides decision patterns for Docker containerization, covering base-image choice and tag pinning, multi-stage layout, BuildKit cache and secret mounts, development versus production Compose files, and DevContainer wiring. Use when writing or changing a Dockerfile, a Compose file or a .devcontainer configuration, or when reducing image size or build time.
type: reference
disable-model-invocation: true
version: "1.0.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [docker, dockerfile, docker-compose, containers, devcontainers]
copyright: "Rubrical Works (c) 2026"
---
# Docker Development
## Purpose
Decision patterns for Dockerfiles, Compose files and DevContainer configuration.
## When to Use This Skill
- Writing or changing a Dockerfile: choosing the base image, splitting stages, ordering layers
- A build is slow or re-downloads dependencies on every change
- A build needs a credential (a private registry token, a cloud key)
- One Compose project has to serve both local development and production
- Wiring a `.devcontainer` configuration, including whether the container needs to run Docker itself
Not covered: pipeline use of the image (see [Left Out](#left-out)).
Syntax checked against Docker and Dev Container docs on 2026-12-24. `<tag>` and `<digest>` mark project-supplied values; examples are layouts to adapt, not files to copy.
## Base Image and Pinning
**Choosing the image**
| Question | Guidance |
|---|---|
| Who publishes it? | Start from a Docker Official Image or a Verified Publisher image; build from a trusted source |
| How large? | Choose the minimal image that still meets the application's requirements. A smaller image has fewer packages to patch and pull |
| Build tools needed at runtime? | No: use a fuller image in the build stage and a minimal one in the final stage (see the next section) |
**Choosing how tightly to pin**
| Pin | Form | Gives | Costs |
|---|---|---|---|
| Moving tag | `FROM <image>:<tag>` | Publisher's rebuilds, security fixes included, arrive on the next pull | Two builds of the same Dockerfile can produce different images |
| Tag and digest | `FROM <image>:<tag>@sha256:<digest>` | The same base on every build; a changed tag cannot alter the image | No automatic security fixes: the pin has to be moved on purpose |
- Never use an untagged image or `latest` as a base: the build then changes without any change to the Dockerfile.
- Pin by digest for reproducible builds or an audited supply chain, paired with a tool that raises the pin (Docker names Dependabot's `docker` ecosystem and Docker Scout).
- Keep the tag beside the digest: the digest decides the pull, the tag tells a reader what it is.
## Multi-Stage Layout and Layer Ordering
**Stages.** Build in one named stage, copy only the result into the next, keeping compilers and dev dependencies out of the final image:
```dockerfile
# syntax=docker/dockerfile:1
FROM node:<tag> AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:<tag> AS runtime
WORKDIR /app
COPY --from=build /app/dist ./dist
CMD ["node", "dist/server.js"]
```
- `FROM <image> AS <name>` names a stage; `COPY --from=<name> <src> <dest>` copies from it.
- `docker build --target <name> .` stops at a stage: build dev or test stages from the production Dockerfile.
- A stage can start from an earlier one (`FROM <name>`), so development and production stages share a base stage.
**Layer order.** Instructions are cached; a changed layer rebuilds every later layer. Order from least to most often changed:
1. Base image and system packages
2. Dependency manifests (`package.json` and its lockfile above), then the dependency install
3. The rest of the source, then the build
Manifests before source: a source edit does not re-run the install.
- A `.dockerignore` file keeps files the build does not need (local dependencies, build output, `.git`) out of the context; patterns work like `.gitignore`.
- Comments go on their own line: a `#` later in an instruction line is passed as an argument, not treated as a comment.
## BuildKit Cache and Secret Mounts
`RUN --mount` gives one `RUN` instruction access to something never written into an image layer. `# syntax=docker/dockerfile:1` is not required (BuildKit bundles a frontend) but Docker recommends it: it pulls the latest stable syntax before the build.
| Need | Mount | Example |
|---|---|---|
| Keep a package manager's download cache between builds | `type=cache` | `RUN --mount=type=cache,target=/root/.npm npm install` |
| Use a file in one step without a `COPY` layer | `type=bind` | `RUN --mount=type=bind,source=requirements.txt,target=/tmp/requirements.txt pip install --requirement /tmp/requirements.txt` |
| Give one step a credential | `type=secret` | `RUN --mount=type=secret,id=aws,target=/root/.aws/credentials <command>` |
**Cache mounts**
- Target: the package manager's own cache directory (tool-specific).
- A cache that needs exclusive access takes `sharing=locked`, which makes a second writer wait. Docker's apt example:
```dockerfile
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
  --mount=type=cache,target=/var/lib/apt,sharing=locked \
  apt-get update && apt-get --no-install-recommends install -y gcc
```
- Cache mounts are builder-local: not exported with `--cache-to` or restored by `--cache-from`, so a fresh CI runner starts empty and layer order still decides CI build time.
**Secret mounts**
- Never pass a secret through `ARG` or `ENV`: both persist in the final image, and an `ENV` value can be read back from its layer.
- Inside the build, a secret is a file at `/run/secrets/<id>` unless the mount says otherwise: `target=<path>` moves the file, and `env=<VAR>` exposes it as an environment variable for that one instruction.
- On the command line, `docker build --secret id=<id>,src=<file> .` reads the secret from a file, and `docker build --secret id=<id>,env=<VAR> .` reads it from a variable on the host. The `env=` here names the source; the secret still arrives as a file unless the mount asks for a variable.
## Development Versus Production Compose Files
One base file plus one file per environment; unrelated files drift apart.
| File | Holds | Read |
|---|---|---|
| `compose.yaml` | What every environment shares: services, images or build contexts, networks, named volumes | Always |
| `compose.override.yaml` | Development only: source mounts or watch rules, debug ports, verbose settings | Automatically, by a plain `docker compose up` |
| `compose.production.yaml` | Production only: the changes listed below | Only when named with `-f` |
```bash
docker compose -f compose.yaml -f compose.production.yaml up -d
```
- A later file merges into, overrides or adds to the earlier ones.
- `-f` turns off the automatic read of `compose.override.yaml`, keeping development settings out of production.
- Prefer the name `compose.yaml` (`docker-compose.yaml` and `docker-compose.yml` still read for backward compatibility). Top-level `version` is obsolete: leave it out.
**What the production file changes** (per Docker's production guidance):
- Removes the volume bindings for application code, so the code that runs is the code in the image
- Binds different host ports
- Sets environment variables differently, such as less verbose logging
- Adds a restart policy such as `restart: always`
- Adds services development does not need, such as a log aggregator
**Development source: bind mount or watch.** A bind mount shares the whole directory; Compose Watch copies changes in and can rebuild on a manifest change:
```yaml
services:
  web:
    build: .
    command: npm start
    develop:
      watch:
        - action: sync
          path: ./web
          target: /src/web
          ignore:
            - node_modules/
        - action: rebuild
          path: package.json
```
- Actions are `sync`, `rebuild` and `sync+restart`. Start with `docker compose up --watch`.
- `ignore` patterns are relative to the rule's `path`.
**Optional services.** A service with `profiles: [debug]` starts only when its profile is enabled (`docker compose --profile debug up`, or the `COMPOSE_PROFILES` variable). Profile: a project tool that should not start by default. Separate file: settings that differ by environment.
## DevContainer Wiring
**Which source the dev container is built from**
| Project has | Use | Properties in `devcontainer.json` |
|---|---|---|
| One Dockerfile, no other services | The Dockerfile | `build.dockerfile` (required), `build.context`, `build.target`, `build.args` |
| A Compose project (database, cache, other services) | The Compose files | `dockerComposeFile`, `service`, `workspaceFolder`, `runServices`, `shutdownAction` |
- Every path is relative to the `devcontainer.json` file.
- `build.target` selects a stage, so the dev container can use a development stage of the production Dockerfile.
- `dockerComposeFile`: one path or an ordered list, later overriding earlier. Reuse the project's `compose.yaml` plus a small dev-container file rather than copying the services:
```json
{
  "dockerComposeFile": ["../compose.yaml", "compose.devcontainer.yaml"],
  "service": "web",
  "workspaceFolder": "/workspace",
  "shutdownAction": "stopCompose"
}
```
- `service` is the one the editor connects to. `runServices` limits which services start; by default all do.
- `shutdownAction` defaults to `stopCompose` for a Compose dev container and `stopContainer` for an image or Dockerfile one.
**Docker inside the dev container: its own daemon, or the host's socket**
Both are Dev Container Features (`features` in `devcontainer.json`); take the version tag from each README.
| | Docker-in-Docker | Host socket (Docker-outside-of-Docker) |
|---|---|---|
| Feature | `ghcr.io/devcontainers/features/docker-in-docker` | `ghcr.io/devcontainers/features/docker-outside-of-docker` |
| How it works | Runs a Docker daemon in the dev container; child containers are independent of the host's | Adds the Docker CLI and reuses the host's Docker socket; containers are siblings on the host |
| Images and cache | Separate from the host: pulled and built again inside | Shared with the host |
| Bind mounts from inside | Paths resolve inside the dev container, as written | Paths resolve on the host. The workspace folder is not bind-mountable by default, and folders outside it are not supported |
| Cost | Needs a privileged container, which has security implications | Anything in the dev container can control the host's Docker daemon |
- Docker-in-Docker: work inside bind-mounts project paths into child containers, or must not see or disturb the host's containers.
- Host socket: the dev container only builds and runs images, and sharing the host's image cache matters.
- With the host socket, a bind mount works only when the path is the same on both sides. The Feature's README gives the wiring: set `workspaceFolder` and `workspaceMount` to `${localWorkspaceFolder}`, or pass the host path in through `remoteEnv` and use it in the mount.
## Left Out
Image scanning, signing, registry push (see `ci-cd-pipeline-design`); Kubernetes and other orchestrators; per-language Dockerfile templates; Docker installation and tutorials.
## Reference Files
- [HOWTO](resources/HOWTO.md) — wiring this skill into a non-IDPF project
