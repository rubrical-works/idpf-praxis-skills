---
name: mermaid-uml
description: Draw UML diagrams (sequence, class, state, use case, activity, component, deployment and more) as Mermaid. Writes a Markdown file holding a mermaid block, which renders on GitHub, plus a companion HTML file that renders the same diagram in any browser. Use when a conversation or a command asks for a UML diagram.
type: invokable
defaultSkill: true
version: "1.2.1"
frameworkCompatibility: ">=0.60.0"
lastUpdated: "2026-12-26"
license: Complete terms in LICENSE.txt
category: documentation
relevantTechStack: [mermaid, uml, diagrams, markdown, documentation]
keywords: [uml, mermaid, sequence diagram, class diagram, state diagram, use case diagram, activity diagram, component diagram, deployment diagram]
copyright: "Rubrical Works (c) 2026"
---
# Mermaid UML
Draws a UML diagram as Mermaid source on request ("draw me a sequence diagram of the login flow"). Mermaid renders natively on GitHub, in Obsidian and in VS Code with a Mermaid extension, so the diagram lives beside the code as diffable, reviewable text.
## When to Use This Skill
- A request names a UML diagram, including one the description does not list: interaction overview, package or object.
- A command such as `/create-prd` needs a diagram in a document it is writing.
## Resources
- `resources/uml-type-map.md`: Mermaid form per UML diagram; native, approximation or not available
- `resources/usecase-syntax.md`: pinned use-case syntax, the only place it is written down
- `resources/viewer-template.html`: self-contained HTML page rendering one Mermaid source in a browser
## Workflow
1. **Pick the form.** Read `resources/uml-type-map.md` and find the requested UML diagram. Its **Fidelity** column decides what the reply says: native, approximation (see Approximations) or not available (see Not Available).
2. **Write the source.** For a use case diagram, read `resources/usecase-syntax.md` first and follow it exactly.
3. **Write the outputs** described under Output.
4. **Check the syntax** of each diagram written, as described under Syntax Check, and report its outcome.
## Output
Each diagram is written as two files with the same base name, in the directory the user or the calling command names (default: the current directory), for example `login-sequence.md` and `login-sequence.html`.
**`<name>.md`** — a heading naming the diagram, then a single ```mermaid fenced block holding the source. No build step.
**`<name>.html`** — a companion page built from `resources/viewer-template.html`, in these steps:
1. Copy the template to `<name>.html`.
2. Escape the source that is inside the ```mermaid block: insert a backslash after every `<` followed by `/`, `\` or `!--`, so `</` becomes `<\/`, `<!--` becomes `<\!--` and a literal `<\` becomes `<\\`. The placeholder sits inside a `<script>` element, where an unescaped `</script` (any letter case) or `<!--` in a label or note would end it early and truncate the diagram; the page removes the one inserted backslash after every `<` before rendering, so labels come back exactly as written.
3. Replace the copy's one `{{MERMAID_SOURCE}}` placeholder with the escaped source. Change nothing else.
4. Check the written `<name>.html`: the text between the source element's opening tag (`<script type="text/plain" id="diagram-source">`) and the template's own closing `</script>`, the one right before `<script type="module">`, must hold no `</` and no `<!--`. If it holds either, the escape missed one: repeat steps 2 and 3 on a fresh copy.
The page's only external dependency is the Mermaid script from a CDN at the pinned major version, so viewing needs internet; say so when handing it over.
The two files must hold the same source. When the diagram changes, rewrite both.
**`<name>.svg`** (rendered, viewable offline) is written beside the pair only when the optional Syntax Check runs and passes.
## Syntax Check
Optional parse check with `mmdc`, CLI of npm package `@mermaid-js/mermaid-cli`. Mermaid 13's built-in `mermaid render` is not used: viewer and `mmdc` are on Mermaid 12, so it would check a different major version than the one that draws.
- **Detect, never install.** Look for `mmdc` on `PATH` (`command -v mmdc`; `where mmdc` in a Windows shell). Never install `mmdc`, `@mermaid-js/mermaid-cli` or Puppeteer, and never ask to: the package needs Puppeteer, its peer dependency, and a headless Chromium, too heavy to require for a diagram.
- **Run it on each diagram written**, including every part of a split diagram (the overview and each detail diagram). Write the source inside the ```mermaid block to a scratch file named `.tmp-<name>-<random suffix>.mmd` (shell out for the suffix), run `mmdc -i "<that file>" -o "<name>.svg"` (the render command `mermaid-cli-setup` verifies an install with) in the directory holding `<name>.md` and `<name>.html`, then delete the scratch file.
- **Report one outcome per diagram**, in these exact words so a calling command can relay them unchanged:
  - Exit 0 — `syntax check passed`: `<name>.svg` stays beside its `<name>.md` and `<name>.html`. The `.svg` is written only when the check passes.
  - Non-zero exit — `syntax check failed`, naming the diagram and quoting `mmdc`'s error. Delete any `<name>.svg` the run left behind; the source still needs fixing.
  - `mmdc` not on `PATH` — `syntax check skipped — mmdc not found`. Write no `.svg`, and never report the diagram as checked: skipped is never a pass.
## Size Budget
Keep each diagram to about 9 nodes — participants, classes, states, actors plus use cases, or boxes, depending on the type. Past that it stops being readable at a glance. If the subject needs more, split into an overview (parts and connections) plus a detail diagram per part needing its insides shown, each within budget with its own `.md` and `.html` pair. Name the split in the reply so the reader knows the detail diagrams exist.
## Approximations
Activity, interaction overview, component, deployment, package and object diagrams have no native Mermaid form (type map names each equivalent). The reply must name it an approximation in plain words — which Mermaid form stands in and what it cannot show — for example: "This is an approximation: Mermaid has no UML component diagram, so this uses a C4 Component diagram, which has no UML ports." Never present an approximated diagram as the UML diagram itself.
## Not Available
Timing, communication, composite structure and profile diagrams have no Mermaid form, native or approximate. When one is requested, the reply must decline in plain words — for example: "Mermaid cannot draw a UML timing diagram, so I have not drawn one." It may offer, only as a labelled alternative, a drawable diagram answering part of the question (sequence in place of communication). Never fake one: do not draw a flowchart or class diagram and call it one of these.
