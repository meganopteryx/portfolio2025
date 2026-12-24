import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/* A date like "2027-01-05". YAML turns unquoted ones into Date objects, so put those back. */
const isoDate = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z.iso.date('Needs a date like "2027-01-05"'),
);

const caseStudies = defineCollection({
  // Entry ids come from the frontmatter slug, or the filename when there isn't one.
  loader: glob({ base: './src/content/case-studies', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    date: isoDate,
    tags: z.array(z.string()).optional(),
    featured: z.boolean().optional(),
    coverImage: z.string().optional(),
    summary: z.string().optional(),
    role: z.string().optional(),
    tools: z.array(z.string()).optional(),
    displayType: z.enum(['gallery', 'case-study', 'external']).optional(),
    gallery: z.array(z.object({ source: z.string(), caption: z.string().optional() })).optional(),
    links: z.object({ live: z.string().optional(), source: z.string().optional() }).optional(),
    /* Keeps a published case study off the portfolio page and the blog; its URL still works. */
    hideFromIndex: z.boolean().default(false),
    /* Visible in `npm run dev` only; not built for production at all. */
    draft: z.boolean().default(false),
  }),
});

const blog = defineCollection({
  // The filename becomes the URL: my-post.mdx is /blog/my-post
  loader: glob({ base: './src/content/blog', pattern: '*.mdx' }),
  schema: z.object({
    title: z.string(),
    date: isoDate,
    /* Shown in the blog list, search results and RSS */
    summary: z.string(),
    tags: z.array(z.string()).optional(),
    coverImage: z.string().optional(),
    /* Visible in `npm run dev` only; not built for production at all. */
    draft: z.boolean().default(false),
  }),
});

export const collections = { caseStudies, blog };
