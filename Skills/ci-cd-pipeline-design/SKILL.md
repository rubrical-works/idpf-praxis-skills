---
name: ci-cd-pipeline-design
description: Guides CI/CD pipeline design, covering architecture patterns, stage design, environment promotion, platform configurations and pipeline security. Use when setting up or optimizing a CI/CD pipeline, adding security scanning, designing multi-environment deployment, or choosing a CI/CD platform.
type: reference
disable-model-invocation: true
version: "1.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-24"
license: Complete terms in LICENSE.txt
category: devops
relevantTechStack: [github-actions, ci, cd, docker, kubernetes]
copyright: "Rubrical Works (c) 2026"
---
# CI/CD Pipeline Design
Full configurations are in the reference files; load the one needed.
## Reference Files
| File | Load it for |
|------|-------------|
| [resources/architecture-patterns.md](resources/architecture-patterns.md) | Pipeline shapes (linear, parallel, matrix, fan-out/fan-in, trunk-based, GitFlow) with GitHub Actions configurations, caching, concurrency control |
| [resources/stage-design.md](resources/stage-design.md) | Build, test, security and deploy stage design, quality gates, deployment strategies, rollback, stage timeouts |
| [resources/platform-examples.md](resources/platform-examples.md) | Complete pipelines for GitHub Actions, GitLab CI, Jenkins (Declarative) and Azure DevOps |
| [resources/security-checklist.md](resources/security-checklist.md) | Checklist: secrets, SAST, dependencies, containers, runners, audit, incident response |
| [resources/HOWTO.md](resources/HOWTO.md) | Using this skill without the IDPF framework |
## Design Rules
On every platform:
1. **Delivery or deployment.** Continuous delivery gates production behind manual approval; continuous deployment does not, and needs feature flags, monitoring and fast rollback before it is safe. Ask which the team wants before designing the deploy stage.
2. **Guard every deploy job** with a branch or event condition (e.g. `if: github.ref == 'refs/heads/main'`), so a pull-request run never deploys.
3. **Deploy what the pipeline built.** Later jobs consume the build job's artifact or image digest; they never rebuild.
4. **Gate on the tool's exit code.** Security and quality gates fail the job through the scanner's own exit status (`trivy image --exit-code 1 --severity CRITICAL,HIGH`, `semgrep --error`, `npm audit --audit-level=high`). Never grep a results file for severity words: a missing file passes silently.
5. **Build, scan, push, sign, in that order.** Scan before push, then sign the pushed digest (`image@sha256:…`), never a tag.
6. **Pin what the pipeline runs.** Pin runtime versions and base images to a supported release, and GitHub Actions to a full commit SHA with the version as a comment (tags can be moved).
7. **Run independent work in parallel.** SAST, secret detection and dependency scanning are independent; only the container scan needs the built image.
## Pipeline Architecture
| Pattern | Pick it when | Watch for |
|---------|--------------|-----------|
| Linear | Simple project, one deployment target | Sequential, so slow as stages grow |
| Parallel | Independent quality gates (tests, lint, security) should give faster feedback | More configuration; may raise runner cost |
| Matrix | The code must be verified across runtimes or operating systems | Resource use grows with every axis |
| Fan-out/Fan-in | Monorepo, or several components feed one integration step | Change detection can miss a dependency between components |
| Multi-environment | Production deployments, compliance or approval requirements | Needs environment-scoped secrets and approvals |
Configurations: [resources/architecture-patterns.md](resources/architecture-patterns.md).
## Stage Design
- **Build:** cache dependencies, install from the lock file, version the artifact and record its git SHA.
- **Test:** run fast tests first; shard or parallelize slow suites; publish coverage from one job.
- **Security:** SAST, secret detection, dependency scan and container scan, each gating on its own exit code (rule 4).
- **Deploy:** automatic to staging with smoke tests; production per rule 1, with a tested rollback.
Thresholds (coverage floor, allowed vulnerability counts, stage timeouts, CI time budget) depend on the codebase and its risk tolerance: ask for them, or state the starting value used. Detail: [resources/stage-design.md](resources/stage-design.md).
## Environment Promotion
Sequential promotion (Dev → QA → Staging → Production) moves one build through each environment, promoting only after the previous environment's checks pass.
| Strategy | Pick it when | Rollback |
|----------|--------------|----------|
| Blue-green | Instant cutover and instant rollback matter more than running two environments | Switch traffic back to the old environment |
| Canary | The platform can split traffic and error rates are monitored | Route all traffic back to the stable version |
| Rolling | Capacity for a second environment is not available | Roll the previous version out the same way |
Step lists and rollback: [resources/stage-design.md](resources/stage-design.md).
## Platform Configurations
Complete pipelines for GitHub Actions, GitLab CI, Jenkins and Azure DevOps: [resources/platform-examples.md](resources/platform-examples.md). Start from the target platform's one rather than writing from memory: its action versions, task names and CLI flags are checked against current releases.
## Security
Work through [resources/security-checklist.md](resources/security-checklist.md) before a pipeline change merges. Secrets come from the platform's secret store or an external vault, environment-scoped, never written to the repository or logs. Prefer short-lived credentials (OIDC) to stored long-lived ones.
## GitHub API Best Practices
For pipelines and automation calling the GitHub API.
### Authentication
- Prefer `GITHUB_TOKEN`, a GitHub App installation token, or OIDC for cloud credentials; a fine-grained personal access token only where none fit.
- `GITHUB_TOKEN` is limited to 1,000 requests per hour per repository.
- Reuse one token across steps; no per-step re-authentication or rapid token create/delete.
### Rate Limits
GitHub enforces primary and secondary rate limits. Handle both from the response headers:
1. If the response has a `retry-after` header, wait that many seconds before retrying.
2. If `x-ratelimit-remaining` is `0`, wait until the time in `x-ratelimit-reset` (UTC epoch seconds).
3. Otherwise wait at least one minute, then increase the wait exponentially between further retries.
To stay under the limits:
- Make requests serially, not concurrently.
- Wait at least one second between `POST`, `PATCH`, `PUT` and `DELETE` requests.
- Use conditional requests (`etag`, `last-modified`): a `304` does not count against the primary rate limit.
- Delay between bulk operations; avoid rapid workflow creation or deletion.
Retry count and backoff multiplier are tunable; the header rules are not.
### Workflow Triggers
- Review triggers so a workflow's output cannot restart it.
- Use `workflow_dispatch` where a run should be manual.
- Limit concurrent runs with `concurrency`:
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```
### Testing GitHub Integrations
- Use a dedicated test account or organization.
- Mock GitHub API calls in unit tests and use recorded responses in integration tests.
- Limit live API calls to end-to-end tests.
## Relationship to Other Skills
- `api-versioning` — API deployment strategies
- `migration-patterns` — database deployment considerations
