import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { isValidProductionOrigin } from './src/lib/site-origin.mjs';

const production = process.env.SITE_ENV === 'production';
const site = process.env.SITE_URL;
if (production && !isValidProductionOrigin(site)) {
  throw new Error(
    'Production builds require SITE_URL as a verified HTTPS origin.',
  );
}
export default defineConfig({
  site: production ? site : undefined,
  integrations: production
    ? [sitemap({ filter: (page) => !/\/404(?:\.html|\/)?$/.test(page) })]
    : [],
  vite: { plugins: [tailwindcss()] },
});
