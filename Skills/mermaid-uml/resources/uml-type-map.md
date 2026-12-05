# UML Type Map
Which Mermaid form draws each UML diagram, from the Mermaid docs (v12.4.0). Read this before choosing a diagram type; the **Fidelity** column decides what the reply must say.
| UML diagram | Mermaid form | Fidelity |
|---|---|---|
| Sequence | `sequenceDiagram` | native |
| Class | `classDiagram` | native |
| State | `stateDiagram-v2` | native |
| Use case | `usecase-beta` | native (beta, Mermaid 12.0.0+) — syntax pinned in `usecase-syntax.md` |
| Activity | `flowchart`, or Swimlanes (beta) when the activity needs partitions | approximation — decisions are diamond nodes, forks and joins are drawn as plain nodes |
| Interaction overview | `flowchart` whose nodes stand for interactions | approximation — each node names a sequence diagram drawn separately |
| Component | C4 Component (`C4Component`) or Architecture (beta, `architecture-beta`) | approximation — no UML ports or provided/required interface lollipops |
| Deployment | C4 Deployment (`C4Deployment`) or Architecture (beta, `architecture-beta`) | approximation — nodes and execution environments, without UML stereotypes |
| Package | `classDiagram` with a `namespace` block per package | approximation — namespaces cannot nest and package dependencies are drawn between classes |
| Object | `classDiagram` with instance-style names (`order1 : Order`) and attribute values | approximation — no underlined instance names |
| Timing | — | not available |
| Communication | — | not available |
| Composite structure | — | not available |
| Profile | — | not available |
