# Integration and Deployment Patterns
## Multi-Framework Integration
Astro supports mixing multiple UI frameworks in a single project.
Each framework integration renders its components independently; they share no state or lifecycle.
### Adding Integrations
```bash
# Add one framework, or several at once (updates astro.config.mjs)
npx astro add react svelte vue
```
### When to Mix Frameworks
| Scenario | Recommended Approach |
|----------|---------------------|
| Team has React and Vue developers | Use both — each team works in their framework |
| Migrating from React to Svelte | Add Svelte, migrate incrementally, remove React when done |
| Need a specific library (e.g., React Three Fiber) | Add React for that component only |
| Building everything from scratch | Pick one framework and stick with it |
| Prototyping with existing component libraries | Use whichever framework the library targets |
### Multi-Framework Considerations
**File extension conflicts:** React and Solid both use `.jsx`/`.tsx`. If using both, configure explicit file inclusion and organize components to match (`src/components/react/`, `src/components/solid/`):
```javascript
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import solid from '@astrojs/solid-js';

export default defineConfig({
  integrations: [
    react({ include: ['**/react/*'] }),
    solid({ include: ['**/solid/*'] }),
  ],
});
```
**State sharing between frameworks:** Framework islands are isolated. They cannot share state directly. For cross-island state:
- Use custom events on `document` or `window`
- Use shared stores via `nanostores` (framework-agnostic)
- Pass data through Astro component props (parent coordinates children)
**Bundle size impact:** Each framework adds its runtime. Measure total JavaScript:
- React runtime: ~40KB gzipped
- Preact runtime: ~3KB gzipped (React-compatible, much smaller)
- Svelte runtime: ~2KB gzipped (compile-time, minimal runtime)
- Vue runtime: ~33KB gzipped
- Solid runtime: ~7KB gzipped
**Decision:** If you only need one or two React components, consider Preact with `compat` mode to reduce bundle size while maintaining React API compatibility.
## Rendering Mode Selection
Astro has two output modes: `static` (default) and `server`. `output: 'hybrid'` was removed in Astro 5 and now fails config validation; what it did is the default static mode plus per-route opt-in.
```
Does this page need real-time data or user-specific content?
  │
  ├─ NO → Static (default)
  │       Pre-rendered at build time, fastest performance
  │
  └─ YES → Does most of the site need dynamic rendering?
              │
              ├─ NO → Static with on-demand routes
              │       Add an adapter, then opt routes in:
              │       export const prerender = false
              │
              └─ YES → Server mode (output: 'server')
                       All routes on demand by default, opt routes into static:
                       export const prerender = true
```
One config covers both non-default cases; only the `output` line differs:
```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  adapter: node({ mode: 'standalone' }),
  // output: 'server',  // uncomment for server mode; omit to stay static
});
```
```astro
---
// src/pages/dashboard.astro — rendered on demand in a static site
export const prerender = false;

const user = await getUser(Astro.cookies.get('session'));
---
<h1>Welcome, {user.name}</h1>
```
## Deployment Adapter Selection
An adapter is required to render any route on demand. A fully prerendered site needs none.
| Adapter | Package | Platform | On-demand pages run in |
|---------|---------|----------|------------------------|
| Node.js | `@astrojs/node` | Self-hosted, Docker, VPS | `standalone` server, or `middleware` behind Express/Fastify |
| Vercel | `@astrojs/vercel` | Vercel | Serverless functions (edge for middleware only, `middlewareMode: 'edge'`) |
| Netlify | `@astrojs/netlify` | Netlify | Netlify Functions, or Netlify Server via `onDemandRendering: 'server'` (edge for middleware only, `middlewareMode: 'edge'`) |
| Cloudflare | `@astrojs/cloudflare` | Cloudflare Workers | Workers (`workerd`) |
**Cloudflare Pages is not supported:** the adapter dropped Pages in v13, the version Astro 6 requires. Migrate Pages projects to Workers.
```bash
# Add adapter (updates astro.config.mjs automatically)
npx astro add vercel    # or netlify, cloudflare, node
```
### Node.js Adapter Modes
**Standalone** (`node({ mode: 'standalone' })`): the build is its own HTTP server. Start it with `node ./dist/server/entry.mjs`.
**Middleware** (`node({ mode: 'middleware' })`): the build exports a `handler` for an existing server. Your server must serve the client files itself, and the order matters: static files first, then the handler.
```javascript
// server.mjs (Express)
import express from 'express';
import { handler as ssrHandler } from './dist/server/entry.mjs';

const app = express();
const base = '/';  // same value as `base` in the Astro config
app.use(base, express.static('dist/client/'));
app.use(ssrHandler);
app.listen(8080);
```
For Fastify, register `@fastify/static` on `dist/client` and `@fastify/middie`, then `app.use(ssrHandler)`.
## Performance Patterns
### Image Optimization
Use Astro's built-in `<Image />` component for local images:
```astro
---
import { Image } from 'astro:assets';
import heroImage from '../assets/hero.jpg';
---
<Image src={heroImage} alt="Hero image" width={800} layout="constrained" />
```
**Benefits:** WebP output by default (AVIF via `format="avif"` or `<Picture formats={['avif', 'webp']} />`), lazy loading, CLS prevention via inferred width/height.
**Responsive `srcset`:** generated only when a `layout` is set (`constrained`, `full-width` or `fixed`) on the image or globally with `image.layout` in config, or when `widths` and `sizes` are given. The default layout is `none`: no `srcset`.
**When NOT to use:** External images from CDNs that already optimize (Cloudinary, Imgix) — pass through with `<img>` instead.
### View Transitions
Two features animate navigation; choose by whether the site stays a multi-page app.
**`<ClientRouter />` — client-side routing (SPA mode).** Intercepts navigation and swaps page content in place, animating with the browser View Transitions API. Required for `transition:persist`.
```astro
---
// src/layouts/Layout.astro
import { ClientRouter } from 'astro:transitions';
---
<html>
  <head>
    <ClientRouter />
  </head>
  <body>
    <slot />
  </body>
</html>
```
```astro
<audio id="player" transition:persist>
  <source src="/music.mp3" />
</audio>
```
Cost: a router script on every page, and scripts that run once per page load may need re-initializing after each navigation.
**Browser-native cross-document view transitions — no router, zero JS.** Omit `<ClientRouter />` and opt in with CSS on every page. Pages still fully reload; the browser animates between them (check browser support):
```css
@view-transition {
  navigation: auto;
}
```
**When to use:** native transitions when you only want animation; `<ClientRouter />` when elements or state must survive navigation.
