# UML Type Map
Which Mermaid form draws each UML diagram. The forms are those of Mermaid 12, which the viewer page and `mmdc` use, and they still parse on Mermaid 13. Read this before choosing a diagram type; the **Fidelity** column decides what the reply must say.
| UML diagram | Mermaid form | Fidelity |
|---|---|---|
| Sequence | `sequenceDiagram` | native |
| Class | `classDiagram` | native |
| State | `stateDiagram-v2` | native |
| Use case | `usecase-beta` | native — the Mermaid 12 keyword (12.0.0+), an alias of `usecase` from Mermaid 13, where the type is no longer beta; syntax pinned in `usecase-syntax.md` |
| Activity | `flowchart`, or Swimlanes (`swimlane-beta`: the Mermaid 12 keyword, an alias of `swimlane` from Mermaid 13, where the type is no longer beta) when the activity needs partitions | approximation — decisions are diamond nodes; a `flowchart` draws forks and joins with the `fork` shape (alias `join`) and the initial and final nodes with the `start` and `stop` shapes, set as `A@{ shape: fork }` |
| Interaction overview | `flowchart` whose nodes stand for interactions | approximation — each node names a sequence diagram drawn separately |
| Component | C4 Component (`C4Component`) or Architecture (`architecture-beta`: the Mermaid 12 keyword, an alias of `architecture` from Mermaid 13, where the type is no longer beta) | approximation — no UML ports or provided/required interface lollipops |
| Deployment | C4 Deployment (`C4Deployment`) or Architecture (`architecture-beta`: the Mermaid 12 keyword, an alias of `architecture` from Mermaid 13, where the type is no longer beta) | approximation — nodes and execution environments, without UML stereotypes |
| Package | `classDiagram` with a `namespace` block per package | approximation — a nested package is a `namespace` block inside another, or a dotted namespace name; package dependencies are drawn between classes |
| Object | `classDiagram` with instance-style names (`order1 : Order`) and attribute values | approximation — no underlined instance names |
| Timing | — | not available |
| Communication | — | not available |
| Composite structure | — | not available |
| Profile | — | not available |
