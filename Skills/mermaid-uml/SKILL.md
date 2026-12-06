---
name: mermaid-uml
description: Draw UML diagrams (sequence, class, state, use case, activity, component, deployment and more) as Mermaid when a conversation asks for one. Writes a Markdown file holding a mermaid block, which renders on GitHub, plus a companion HTML file that renders the same diagram in any browser.
type: invokable
defaultSkill: true
version: "1.1.0"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-06"
license: Complete terms in LICENSE.txt
category: documentation
relevantTechStack: [mermaid, uml, diagrams, markdown, documentation]
keywords: [uml, mermaid, sequence diagram, class diagram, state diagram, use case diagram, activity diagram, component diagram, deployment diagram]
copyright: "Rubrical Works (c) 2026"
---
# Mermaid UML
Draws a UML diagram as Mermaid source on request. Mermaid renders on GitHub, Obsidian and VS Code (Mermaid extension), so the diagram diffs and reviews as text.
## When to Use
- User asks for a UML diagram by name: sequence, class, state, use case, activity, interaction overview, component, deployment, package or object.
- A command (e.g. `/create-prd`) needs a diagram in a document it writes.
## Resources
| File | Purpose |
|------|---------|
| `resources/uml-type-map.md` | Mermaid form per UML diagram; native, approximation or not available |
| `resources/usecase-syntax.md` | Pinned beta use-case syntax — the only place it is written down |
| `resources/viewer-template.html` | Self-contained HTML page rendering one Mermaid source in a browser |
## Workflow
1. **Pick the form.** Find the diagram in `resources/uml-type-map.md`; its **Fidelity** column decides the reply: native, approximation (see Approximations) or not available (see Not Available).
2. **Write the source.** Use case: read `resources/usecase-syntax.md` first and follow it exactly.
3. **Write the outputs** per Output.
4. **Check the syntax** of each diagram written per Syntax Check; report its outcome.
## Output
Two files, same base name, in the directory the user or calling command names (default: current directory), e.g. `login-sequence.md` and `login-sequence.html`:
1. **`<name>.md`** — heading naming the diagram, then one ```mermaid fenced block holding the source. Renders on GitHub, Obsidian, VS Code; no build step.
2. **`<name>.html`** — copy `resources/viewer-template.html`, replace its one `{{MERMAID_SOURCE}}` placeholder with the same source, escaped first: insert a backslash after every `<` followed by `/`, `\` or `!--` (`</` → `<\/`, `<!--` → `<\!--`, literal `<\` → `<\\`). The placeholder is inside `<script>`; an unescaped `</script` (any case) or `<!--` in a label or note would end it early and truncate the diagram. The page removes the one inserted backslash after every `<` before rendering, so labels come back exactly. Change nothing else. The page loads one Mermaid script from a CDN at the pinned major version, so viewing needs internet; say so when handing it over.
Both files must hold the same source; when the diagram changes, rewrite both.
A third file, **`<name>.svg`**, is written beside the pair only when the optional Syntax Check runs and passes: the rendered diagram, viewable offline in any browser.
## Syntax Check
Optional check that the Mermaid source parses, with the official Mermaid CLI, `mmdc` (npm package `@mermaid-js/mermaid-cli`).
- **Detect, never install.** Look for `mmdc` on `PATH` (`command -v mmdc`; `where mmdc` in a Windows shell). Never install `mmdc`, `@mermaid-js/mermaid-cli` or Puppeteer, and never ask to: the CLI pulls in Puppeteer and a headless Chromium, too heavy to require for a diagram.
- **Run it on each diagram written**, including every part of a split diagram (overview and each detail). Write the ```mermaid block's source to a scratch file `.tmp-<name>-<random suffix>.mmd` (shell out for the suffix), run `mmdc -i "<that file>" -o "<name>.svg"` (the render command `mermaid-cli-setup` verifies an install with) in the directory holding `<name>.md` and `<name>.html`, then delete the scratch file.
- **Report one outcome per diagram**, in these exact words so a calling command can relay them unchanged:
  - Exit 0 — `syntax check passed`: `<name>.svg` stays beside its `<name>.md` and `<name>.html`.
  - Non-zero exit — `syntax check failed`, naming the diagram and quoting `mmdc`'s error. Delete any `<name>.svg` the run left behind; the source still needs fixing.
  - `mmdc` not on `PATH` — `syntax check skipped — mmdc not found`. Write no `.svg`, and never report the diagram as checked: skipped is never a pass.
An `.svg` is written only when the check passes; a failed or skipped diagram has the `.md`/`.html` pair alone. The viewer page loads Mermaid 12 (`mermaid@12`), and `mmdc` 12.2.0 declares `"mermaid": "^12.2.0"` ([`package.json`](https://github.com/mermaid-js/mermaid-cli/blob/12.2.0/package.json#L40)), so the check and the page use the same major version.
## Size Budget
~9 nodes per diagram (participants, classes, states, actors plus use cases, or boxes). More → split into an overview diagram of the parts and their connections plus one detail diagram per part needing its insides, each within budget, each with its own `.md`/`.html` pair. Name the split in the reply.
## Approximations
Activity, interaction overview, component, deployment, package and object diagrams have no native Mermaid form; the type map names the stand-in. The reply must name it an approximation in plain words — which Mermaid form stands in and what it cannot show — e.g. "This is an approximation: Mermaid has no UML component diagram, so this uses a C4 Component diagram, which has no UML ports." Never present it as the UML diagram itself.
## Not Available
Timing, communication, composite structure and profile diagrams have no Mermaid form. Decline in plain words — e.g. "Mermaid cannot draw a UML timing diagram, so I have not drawn one." May offer a drawable diagram answering part of the question (sequence in place of communication), only as a labelled alternative. Never fake one: no flowchart or class diagram called a timing, communication, composite structure or profile diagram.
