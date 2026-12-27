# Pre-Slim Catalog Archive — 2026-05-16
Source of the pre-slim catalog (31 paradigms / 22 structures / 22 strategies) preserved here for auditability per Enhancement #215 AC8.
## Why archived
The pre-slim catalog mixed algorithmic paradigms (palette role — anchors recognition for subagents) with architecture/SE paradigms (routing-substrate role — implied a fixed pattern taxonomy). Subagents already supply specifics from their own training. The slim catalog keeps the algorithmic families as recognition anchors and collapses the architectural families into two umbrella entries (`system-architecture`, `data-and-service-design`) whose sub-variants harvest the most useful patterns from the retired entries.
## Paradigm mapping (retired → slim)
| Retired paradigm | New family | Preserved as |
|---|---|---|
| greedy | greedy | family (unchanged) |
| dynamic-programming | dynamic-programming | family (unchanged) |
| divide-and-conquer | divide-and-conquer | family (unchanged) |
| graph-traversal | graph-traversal | family (unchanged) |
| backtracking-and-constraint-search | backtracking-and-constraint-search | family (unchanged) |
| randomized-algorithms | randomized-algorithms | family (unchanged) |
| mathematical-and-number-theoretic | mathematical-and-number-theoretic | family (unchanged) |
| simulation-and-state-machines | simulation-and-state-machines | family (unchanged) |
| layered-architecture | system-architecture | subVariant |
| event-driven-architecture | system-architecture | subVariant |
| plugin-and-extension | system-architecture | subVariant |
| rendering-architecture | system-architecture | subVariant |
| component-architecture | system-architecture | subVariant |
| scaling-architecture | system-architecture | subVariant |
| deployment-model | system-architecture | subVariant |
| cache-architecture | system-architecture | subVariant |
| optimization-approach | system-architecture | subVariant |
| test-infrastructure | system-architecture | subVariant |
| actor-model | system-architecture | subVariant |
| consensus-protocol | system-architecture | subVariant |
| distributed-transaction | system-architecture | subVariant |
| relational-modeling | data-and-service-design | subVariant |
| document-modeling | data-and-service-design | subVariant |
| polyglot-persistence | data-and-service-design | subVariant |
| resource-oriented | data-and-service-design | subVariant |
| query-oriented | data-and-service-design | subVariant |
| rpc-oriented | data-and-service-design | subVariant |
| auth-architecture | data-and-service-design | subVariant |
| authorization-model | data-and-service-design | subVariant |
| observability-pillar | data-and-service-design | subVariant |
| monitoring-philosophy | data-and-service-design | subVariant |
## Structure mapping (retired → slim)
| Retired structure | New family | Preserved as |
|---|---|---|
| heap-priority-queue | heap-priority-queue | family (unchanged) |
| tree-variants | tree-variants | family (unchanged) |
| hash-based-structures | hash-based-structures | family (unchanged) |
| graph-representations | graph-representations | family (unchanged) |
| union-find | union-find | family (unchanged) |
| monotonic-stack-and-queue | monotonic-stack-and-queue | family (unchanged) |
| sliding-window-and-two-pointer | sliding-window-and-two-pointer | family (unchanged) |
| bit-manipulation-and-bitsets | bit-manipulation-and-bitsets | family (unchanged) |
| service-container | infrastructure-component | sub-pattern |
| message-channel | infrastructure-component | sub-pattern |
| sandbox-environment | infrastructure-component | sub-pattern |
| configuration-layer | infrastructure-component | sub-pattern |
| api-gateway | infrastructure-component | sub-pattern |
| contract-definition | infrastructure-component | sub-pattern |
| distributed-lock | infrastructure-component | sub-pattern |
| message-queue | infrastructure-component | sub-pattern |
| orchestration-layer | infrastructure-component | sub-pattern |
| credential-store | infrastructure-component | sub-pattern |
| index-strategy | data-and-telemetry-layer | sub-pattern |
| migration-pipeline | data-and-telemetry-layer | sub-pattern |
| state-store | data-and-telemetry-layer | sub-pattern |
| telemetry-pipeline | data-and-telemetry-layer | sub-pattern |
## Strategy mapping (retired → slim)
| Retired strategy | New family | Preserved as |
|---|---|---|
| offline-vs-online | offline-vs-online | family (unchanged) |
| forward-vs-reverse-processing | forward-vs-reverse-processing | family (unchanged) |
| problem-transformation-reduction | problem-transformation-reduction | family (unchanged) |
| primal-vs-dual-complement-framing | primal-vs-dual-complement-framing | family (unchanged) |
| eager-vs-lazy-evaluation | eager-vs-lazy-evaluation | family (unchanged) |
| push-vs-pull-propagation | push-vs-pull-propagation | family (unchanged) |
| divide-the-domain | divide-the-domain | family (unchanged) |
| coordinate-dimension-reduction | coordinate-dimension-reduction | family (unchanged) |
| amortization-and-potential | amortization-and-potential | family (unchanged) |
| boundary-isolation | system-evolution-and-trade-off | sub-pattern |
| fixture-and-seed | system-evolution-and-trade-off | sub-pattern |
| environment-override | system-evolution-and-trade-off | sub-pattern |
| denormalization-for-read | system-evolution-and-trade-off | sub-pattern |
| schema-evolution | system-evolution-and-trade-off | sub-pattern |
| api-versioning-strategy | system-evolution-and-trade-off | sub-pattern |
| consistency-trade-off | system-evolution-and-trade-off | sub-pattern |
| idempotency-design | system-evolution-and-trade-off | sub-pattern |
| hydration-strategy | system-evolution-and-trade-off | sub-pattern |
| invalidation-pattern | system-evolution-and-trade-off | sub-pattern |
| zero-trust-approach | system-evolution-and-trade-off | sub-pattern |
| environment-promotion | system-evolution-and-trade-off | sub-pattern |
| sampling-approach | system-evolution-and-trade-off | sub-pattern |
## cross-references.json migration
Signals referencing retired IDs were rewritten to reference the new family IDs. The pre-slim `cross-references.json` is preserved in this archive for diff/audit purposes.
