// @ts-check
import { defineConfig } from 'astro/config';
import { prepareMediaCache } from './scripts/prepare-media-cache.mjs';

const site = process.env.PUBLIC_SITE_URL || 'https://geeekerk.github.io';
const base = process.env.PUBLIC_BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [{
    name: 'setsuna-same-origin-media',
    hooks: {
      'astro:build:start': async ({ logger }) => {
        await prepareMediaCache({ logger });
      },
    },
  }],
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  image: {
    remotePatterns: [{ protocol: 'https' }],
  },
});
