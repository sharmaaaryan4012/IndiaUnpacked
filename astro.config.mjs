import { defineConfig } from 'astro/config';

// The domain is not chosen yet. Set SITE_URL when it is; canonical URLs, the sitemap and llms.txt follow it.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://india-unpacked.saaryan.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
