---
name: electron-cross-build
type: reference
disable-model-invocation: true
defaultSkill: false
version: "1.2.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-23"
description: Cross-compiles Electron apps from Linux to produce Windows executables. Use when building, packaging or signing a Windows Electron app on a Linux host, in Docker or on a CI runner (GitHub Actions, GitLab CI) with electron-builder or Electron Forge, including NSIS installers and native modules.
license: Complete terms in LICENSE.txt
category: platform
relevantTechStack: [electron, linux, windows, wine, docker, electron-builder, electron-forge]
keywords:
  - electron
  - cross-compile
  - windows
  - linux
  - wine
  - electron-builder
  - electron-forge
  - nsis
  - code-signing
copyright: "Rubrical Works (c) 2026"
---
# Electron Cross-Build
Cross-compiling Electron apps from Linux to Windows: toolchain setup, native modules, installers, code signing.
## Prerequisites
- Linux host (Ubuntu/Debian recommended) or Docker
- Node.js and npm
- Wine, for Windows-specific build steps such as editing the executable's icon and version metadata (not needed for file-based code signing)
- Mono as well as Wine, only for the Electron Forge Squirrel.Windows maker
- electron-builder or Electron Forge
- Docker (optional, for containerized builds)
## Responsibility Acknowledgement Gate
Implements the **`responsibility-gate`** pattern. See `Skills/responsibility-gate/SKILL.md` for the full contract.
- **When this fires:** before installing Wine, Mono, Docker images (e.g., `ghcr.io/electron-userland/builder:wine`), or electron-builder/electron-forge toolchain components required to cross-compile Windows targets from Linux.
- **What is asked:** acceptance of responsibility for the change this skill will make to system-level packages (Wine, Mono via apt/sudo), Docker image cache, the project's `package.json`/`node_modules`, and build output directories.
- **On decline:** exit cleanly; report "Declined — no changes made."; make no system changes.
- **Persistence:** per-invocation. The gate re-fires on every subsequent invocation that proposes an execution path; acceptance is never persisted across runs.
Use `AskUserQuestion` with the two required options (`"I accept responsibility — proceed"` and `"Decline — exit without changes"`). See the `responsibility-gate` skill for allowed additional options.
## Choosing a Toolchain
- **Host Wine** when you control the build machine.
- **The `ghcr.io/electron-userland/builder:wine` image** when the build must be reproducible (`wine-mono` for Squirrel.Windows). Pin it by digest in CI.
- **A Windows runner** when a native module has no Windows build. Neither choice above can compile one.
Setup is in [guide section 1](resources/cross-build-guide.md#1-toolchain-setup), electron-builder configuration in section 2 and Electron Forge in section 3. On Linux, `@electron-forge/maker-squirrel` needs both Wine and Mono; `@electron-forge/maker-zip` needs neither.
For failures, see the guide's [Troubleshooting](resources/cross-build-guide.md#troubleshooting) table.
## Resources
| Resource | Description |
|----------|-------------|
| [cross-build-guide.md](resources/cross-build-guide.md) | Comprehensive guide for Linux-to-Windows cross-compilation |
| [HOWTO.md](resources/HOWTO.md) | Using this skill in a project without the IDPF framework |
