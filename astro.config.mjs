// @ts-check
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import rehypeNote from './src/lib/rehype-note.mjs';

export default defineConfig({
  site: 'https://pandengyao.github.io',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', zh: 'zh-CN' } },
      filter: (page) => !page.includes('/404'),
    }),
  ],
  markdown: {
    processor: unified({
      // GitHub-style `$`x`$` is converted to `$$x$$` by scripts/sync-notes.mjs, so a lone `$`
      // (prices, shell variables) never starts a formula.
      remarkPlugins: [[remarkMath, { singleDollarTextMath: false }]],
      rehypePlugins: [[rehypeKatex, { throwOnError: false, strict: false }], rehypeNote],
      remarkRehype: { footnoteLabel: ' ', footnoteBackLabel: '↩' },
    }),
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
      defaultColor: false,
      wrap: false,
    },
  },
  image: {
    layout: 'constrained',
    breakpoints: [480, 800, 1200, 1600],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
