# Content Collections Patterns
## When to Use Content Collections
| Scenario | Use Collections? | Why |
|----------|:-:|-----|
| Blog posts with consistent frontmatter | Yes | Schema validates all posts, TypeScript catches missing fields |
| Product catalog with shared attributes | Yes | Type-safe queries, cross-references to categories |
| Documentation with structured metadata | Yes | Enforced structure, generated nav from collection queries |
| Single standalone page | No | No benefit — just use a `.astro` page |
| Static assets (images, PDFs) | No | Use `public/` or `src/assets/` instead |
| Data requiring real-time updates | Yes (live collection) | Build-time collections are frozen at build; a live collection fetches at request time (see [Live Collections](#live-collections)). An API endpoint remains an option |
## Collection Definition
Define build-time collections in `src/content.config.ts`. Every collection needs a `loader`: without one the build fails ("Collections must have a `loader` defined").
```typescript
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(160),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    author: z.string(),
    image: z.object({
      src: z.string(),
      alt: z.string(),
    }).optional(),
  }),
});

export const collections = { blog };
```
**Zod:** import `z` from `astro/zod`; the `z` export of `astro:content` is deprecated since Astro 6. Astro 6+ ships Zod 4: string formats are top-level (`z.email()`, not `z.string().email()`), and a `.default()` value must match the type after any `.transform()`.
## Live Collections
For data that must be current on every request (stock, prices, CMS previews), define a live collection in `src/live.config.ts` with a live loader from the data source's package or your own:
```typescript
import { defineLiveCollection } from 'astro:content';
import { storeLoader } from '@mystore/astro-loader';  // example loader package

const products = defineLiveCollection({
  loader: storeLoader({ apiKey: process.env.STORE_API_KEY }),
});

export const collections = { products };
```
Queries return errors instead of throwing:
```astro
---
import { getLiveEntry } from 'astro:content';

const { entry: product, error } = await getLiveEntry('products', Astro.params.slug);
if (!product || error) return Astro.rewrite('/404');
---
```
**Constraints:** needs an adapter (the page renders on demand); no MDX rendering and no image optimization at runtime. Keep content that changes only on deploy in build-time collections.
## Schema Design Patterns
Snippets assume the imports from [Collection Definition](#collection-definition).
### Pattern 1: Progressive Required Fields
Start with few required fields and add new ones as `.optional()`. Adding optional fields is non-breaking. Making a field required later forces you to update all existing content.
### Pattern 2: Discriminated Unions
Different content types sharing a collection with type-safe branching:
```typescript
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('landing'),
      hero: z.string(),
      cta: z.string(),
    }),
    z.object({
      type: z.literal('article'),
      author: z.string(),
      pubDate: z.coerce.date(),
    }),
  ]),
});
```
### Pattern 3: Cross-Collection References
Link related entries across collections with type-safe references:
```typescript
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const authors = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/authors' }),
  schema: z.object({
    name: z.string(),
    bio: z.string(),
    avatar: z.string(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    author: reference('authors'),  // Type-safe link
    relatedPosts: z.array(reference('blog')).default([]),
  }),
});

export const collections = { authors, blog };
```
**Querying referenced data:**
```typescript
const post = await getEntry('blog', 'my-post');
const author = await getEntry(post.data.author);
// author is fully typed as Authors collection entry
```
### Pattern 4: Computed Fields via Transform
Derive fields from existing data:
```typescript
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    pubDate: z.coerce.date(),
  }).transform((data) => ({
    ...data,
    isRecent: data.pubDate > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
  })),
});
```
## Querying Patterns
### Filter Drafts
`getCollection` returns every entry unless filtered, so drafts reach production by default:
```typescript
import { getCollection } from 'astro:content';

const posts = await getCollection('blog', ({ data }) => {
  return import.meta.env.PROD ? !data.draft : true;
});
```
### Paginate
```typescript
// In src/pages/blog/[...page].astro
export async function getStaticPaths({ paginate }) {
  const posts = await getCollection('blog');
  return paginate(posts.sort((a, b) =>
    b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
  ), { pageSize: 10 });
}
```
### Render Content
```astro
---
import { getEntry, render } from 'astro:content';

const post = await getEntry('blog', 'hello-world');
const { Content, headings } = await render(post);
---
<article>
  <h1>{post.data.title}</h1>
  <Content />
</article>
```
## Design Judgments
Both are project decisions; choose by the criterion, not by a fixed rule.
- **Validation strictness:** a constraint in the schema fails the build for every entry that breaks it. Make a field required or bounded (`.max(160)` on a description) when a failed build is the outcome you want, such as an SEO limit. Use `.optional()` or `.default()` when content may legitimately omit the field.
- **One collection or several:** keep content types in one collection (Pattern 2) when they share a route and are listed together. Use separate collections when they are queried and routed separately; a single collection whose schema is the union of every field loses the type safety collections exist for.
