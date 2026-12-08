// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { markdownMath } from './src/utils/markdown-math.mjs';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://alexyelab.com',

  redirects: {
    '/blog/2026-10-14-taming-the-titans-第2节与第3节阅读笔记':
      '/blog/2026-10-14-taming-titans',
  },

  integrations: [sitemap()],

  vite: {
    plugins: [tailwindcss()],
  },

  markdown: {
    syntaxHighlight: 'shiki',
    processor: satteri({
      features: { math: true },
      mdastPlugins: [markdownMath],
    }),
  },
});
