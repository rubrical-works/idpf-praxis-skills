# Use Case Diagram Syntax (`usecase-beta`)
**Source:** https://mermaid.js.org/syntax/usecase.html. This is the Mermaid 12 syntax (12.0.0 or later), which the viewer page and `mmdc` use. `usecase-beta` is the Mermaid 12 keyword; from Mermaid 13 it is an alias of `usecase`, where the type is no longer beta, so this syntax still parses there.
This file is the **only** place in the skill where the use-case syntax is written down; SKILL.md and the type map point here.
## Rules
| Element | Syntax | Notes |
|---|---|---|
| Header | `usecase-beta` | First line of the diagram |
| Actor | `actor Name` | The name is also the label |
| Actor with a label | `actor Id("Label")` | Use when the label has spaces |
| Use case | `Id("Label")` | One per line |
| System boundary | `systemBoundary Name`, then its members one per line, then `end` | One level deep only — a boundary cannot contain another. Braces are not valid |
| Association | `A --> B` | Actor to use case |
| Include | `X ..> : include Y` | X always includes Y |
| Extend | `X ..> : extend Y` | X optionally extends Y |
## Example
```mermaid
usecase-beta
    actor Customer
    actor Clerk("Store Clerk")
    systemBoundary Checkout
        Browse("Browse catalog")
        Pay("Pay for order")
        Login("Log in")
        Coupon("Apply coupon")
    end
    Customer --> Browse
    Customer --> Pay
    Clerk --> Pay
    Pay ..> : include Login
    Coupon ..> : extend Pay
```
## If It Fails to Render
The renderer is older than Mermaid 12.0.0, or the syntax has changed. Check the source page above and update this file.
