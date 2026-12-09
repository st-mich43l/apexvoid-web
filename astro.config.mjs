import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const production = process.env.SITE_ENV === 'production';
const site = process.env.SITE_URL;
if (production && (!site || !/^https:\/\/[^/]+\/?$/.test(site))) {
  throw new Error(
    'Production builds require SITE_URL as a verified HTTPS origin.',
  );
}
export default defineConfig({
  site: production ? site : undefined,
  integrations: production ? [sitemap()] : [],
  vite: { plugins: [tailwindcss()] },
});
