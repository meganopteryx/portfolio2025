import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const caseStudies = defineCollection({
  // Entry ids come from the frontmatter slug, or the filename when there isn't one.
  loader: glob({ base: './src/content/case-studies', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    date: z.string().optional(),
    tags: z.array(z.string()).optional(),
    featured: z.boolean().optional(),
    coverImage: z.string().optional(),
    summary: z.string().optional(),
    role: z.string().optional(),
    tools: z.array(z.string()).optional(),
    displayType: z.enum(['gallery', 'case-study', 'external']).optional(),
    gallery: z.array(z.object({ source: z.string(), caption: z.string().optional() })).optional(),
    links: z.object({ live: z.string().optional(), source: z.string().optional() }).optional(),
    /* Keeps a published case study off the portfolio page; its URL still works. */
    hideFromIndex: z.boolean().default(false),
    /* Visible in `npm run dev` only; not built for production at all. */
    draft: z.boolean().default(false),
  }),
});

export const collections = { caseStudies };
