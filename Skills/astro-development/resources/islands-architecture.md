# Islands Architecture Decision Guide
SKILL.md's directive table says when each directive loads; this file adds how to choose and each directive's options.
## Choosing a Directive
**One hard rule, checked first:** a component that cannot server-render (Canvas, WebGL, Web Audio, a widget that assumes a DOM) takes `client:only="<framework>"`, wherever it sits on the page. Every other directive still renders the component on the server, so it would fail there.
For everything else, pick the latest loading point the user will not notice. These overlap; they are a priority order, not a strict tree:
| Situation | Directive |
|-----------|-----------|
| No browser interactivity | None (static HTML, zero JS) |
| Only matters at some screen sizes | `client:media="(query)"` |
| Below the fold, or expensive to hydrate | `client:visible` |
| Visible but not urgent (comments, share buttons) | `client:idle` |
| Above the fold and used in the first seconds (buy button, login form) | `client:load` |
Each `client:load` adds to the initial JavaScript and should be justified by first-seconds interaction; a content page usually needs none, an app-like dashboard may need many. Never add directives "just to be safe": only the interactive leaf gets one, not its static parents.
```astro
<Header />
<Features>
  <FeatureDemo client:visible />  <!-- Only the demo needs JS -->
</Features>
<Footer />
```
## Directive Options
### `client:idle`
Hydrates when the browser fires `requestIdleCallback`. An optional timeout guarantees hydration within a maximum time:
```astro
<CommentSection client:idle={{timeout: 3000}} postId="123" />
```
### `client:visible`
Hydrates when the component enters the viewport (`IntersectionObserver`). An optional `rootMargin` starts loading before it is visible:
```astro
<ImageGallery client:visible={{rootMargin: "200px"}} images={galleryData} />
```
### `client:media`
Hydrates only when the media query matches; if it never matches, the JavaScript is never loaded.
```astro
<MobileMenu client:media="(max-width: 768px)" />
```
**Important:** The component still renders its HTML on all viewports — only the JavaScript hydration is conditional.
### `client:only`
Renders entirely on the client; no server-side HTML is generated. The framework name is required as a string: `client:only="react"`, never a bare `client:only`.
```astro
<CanvasEditor client:only="react">
  <p slot="fallback">Loading editor...</p>
</CanvasEditor>
```
The `fallback` slot shows until the component renders. Do not use `client:only` for components that can server-render: `client:load` gives better SEO and initial paint.
