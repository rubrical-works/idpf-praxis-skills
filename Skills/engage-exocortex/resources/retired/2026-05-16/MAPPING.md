# Pre-Slim Catalog Archive — 2026-05-16
Pre-slim catalog (31 paradigms / 22 structures / 22 strategies), kept for auditability (#215 AC8).
## Why archived
The pre-slim catalog mixed algorithmic paradigms (palette role — recognition anchors for subagents) with architecture/SE paradigms (routing-substrate role — implied a fixed pattern taxonomy). Subagents supply specifics from training. The slim catalog keeps algorithmic families as anchors and collapses architectural families into two umbrellas (`system-architecture`, `data-and-service-design`) whose sub-variants harvest the most useful retired patterns.
## Paradigm mapping (retired → slim)
Unchanged families (same id): greedy, dynamic-programming, divide-and-conquer, graph-traversal, backtracking-and-constraint-search, randomized-algorithms, mathematical-and-number-theoretic, simulation-and-state-machines.
|Retired paradigm|New family|Preserved as|
|---|---|---|
|layered-architecture|system-architecture|subVariant|
|event-driven-architecture|system-architecture|subVariant|
|plugin-and-extension|system-architecture|subVariant|
|rendering-architecture|system-architecture|subVariant|
|component-architecture|system-architecture|subVariant|
|scaling-architecture|system-architecture|subVariant|
|deployment-model|system-architecture|subVariant|
|cache-architecture|system-architecture|subVariant|
|optimization-approach|system-architecture|subVariant|
|test-infrastructure|system-architecture|subVariant|
|actor-model|system-architecture|subVariant|
|consensus-protocol|system-architecture|subVariant|
|distributed-transaction|system-architecture|subVariant|
|relational-modeling|data-and-service-design|subVariant|
|document-modeling|data-and-service-design|subVariant|
|polyglot-persistence|data-and-service-design|subVariant|
|resource-oriented|data-and-service-design|subVariant|
|query-oriented|data-and-service-design|subVariant|
|rpc-oriented|data-and-service-design|subVariant|
|auth-architecture|data-and-service-design|subVariant|
|authorization-model|data-and-service-design|subVariant|
|observability-pillar|data-and-service-design|subVariant|
|monitoring-philosophy|data-and-service-design|subVariant|
## Structure mapping (retired → slim)
Unchanged families (same id): heap-priority-queue, tree-variants, hash-based-structures, graph-representations, union-find, monotonic-stack-and-queue, sliding-window-and-two-pointer, bit-manipulation-and-bitsets.
|Retired structure|New family|Preserved as|
|---|---|---|
|service-container|infrastructure-component|sub-pattern|
|message-channel|infrastructure-component|sub-pattern|
|sandbox-environment|infrastructure-component|sub-pattern|
|configuration-layer|infrastructure-component|sub-pattern|
|api-gateway|infrastructure-component|sub-pattern|
|contract-definition|infrastructure-component|sub-pattern|
|distributed-lock|infrastructure-component|sub-pattern|
|message-queue|infrastructure-component|sub-pattern|
|orchestration-layer|infrastructure-component|sub-pattern|
|credential-store|infrastructure-component|sub-pattern|
|index-strategy|data-and-telemetry-layer|sub-pattern|
|migration-pipeline|data-and-telemetry-layer|sub-pattern|
|state-store|data-and-telemetry-layer|sub-pattern|
|telemetry-pipeline|data-and-telemetry-layer|sub-pattern|
## Strategy mapping (retired → slim)
Unchanged families (same id): offline-vs-online, forward-vs-reverse-processing, problem-transformation-reduction, primal-vs-dual-complement-framing, eager-vs-lazy-evaluation, push-vs-pull-propagation, divide-the-domain, coordinate-dimension-reduction, amortization-and-potential.
|Retired strategy|New family|Preserved as|
|---|---|---|
|boundary-isolation|system-evolution-and-trade-off|sub-pattern|
|fixture-and-seed|system-evolution-and-trade-off|sub-pattern|
|environment-override|system-evolution-and-trade-off|sub-pattern|
|denormalization-for-read|system-evolution-and-trade-off|sub-pattern|
|schema-evolution|system-evolution-and-trade-off|sub-pattern|
|api-versioning-strategy|system-evolution-and-trade-off|sub-pattern|
|consistency-trade-off|system-evolution-and-trade-off|sub-pattern|
|idempotency-design|system-evolution-and-trade-off|sub-pattern|
|hydration-strategy|system-evolution-and-trade-off|sub-pattern|
|invalidation-pattern|system-evolution-and-trade-off|sub-pattern|
|zero-trust-approach|system-evolution-and-trade-off|sub-pattern|
|environment-promotion|system-evolution-and-trade-off|sub-pattern|
|sampling-approach|system-evolution-and-trade-off|sub-pattern|
## cross-references.json migration
Signals referencing retired IDs now reference the new family IDs. The pre-slim `cross-references.json` is kept in this archive for diff/audit.
