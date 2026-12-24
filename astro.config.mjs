import { defineConfig, envField } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import netlify from '@astrojs/netlify';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://meganopteryx.com',
  // URLs have no trailing slash: /about is built as about.html
  trailingSlash: 'never',
  build: { format: 'file' },
  server: { port: 5173 },
  integrations: [
    react(),
    mdx(),
    // Products come from Square after the build, so they have a sitemap of their own
    sitemap({ customSitemaps: ['https://meganopteryx.com/sitemap-shop.xml'] }),
  ],
  // Pages are still built ahead of time, except the ones with `prerender = false` (the shop)
  // devFeatures imitates Netlify locally; nothing here needs it, and it logs errors
  adapter: netlify({ devFeatures: false }),
  session: false,
  image: {
    // Where Square keeps product photos, so Netlify is allowed to resize them
    remotePatterns: ['sandbox', 'production'].map((name) => ({
      protocol: 'https',
      hostname: `items-images-${name}.s3.us-west-2.amazonaws.com`,
    })),
  },
  // Settings for Square, from .env locally and from Netlify's settings when deployed.
  // Optional: without them the site builds and runs, just with no products.
  env: {
    schema: {
      SQUARE_ENVIRONMENT: envField.enum({
        context: 'server',
        access: 'secret',
        values: ['sandbox', 'production'],
        default: 'sandbox',
      }),
      SQUARE_ACCESS_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      SQUARE_LOCATION_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  markdown: {
    // Leave quotes and dashes exactly as typed
    processor: satteri({ features: { smartPunctuation: false } }),
  },
});
