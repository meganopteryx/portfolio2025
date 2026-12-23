import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://meganopteryx.com',
  // URLs have no trailing slash: /about is built as about.html
  trailingSlash: 'never',
  build: { format: 'file' },
  server: { port: 5173 },
  integrations: [react(), mdx(), sitemap()],
  markdown: {
    // Leave quotes and dashes exactly as typed
    processor: satteri({ features: { smartPunctuation: false } }),
  },
});
