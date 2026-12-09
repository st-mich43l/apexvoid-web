import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const origin = 'https://apexvoid.net';
const routes = ['', 'products/', 'products/photobooth/', 'about/', 'contact/'];
const text = (file) => readFileSync(join('dist', file), 'utf8');
const sitemap = text('sitemap-0.xml');
for (const route of routes) {
  for (const prefix of ['', 'vi/']) {
    const path = `${prefix}${route}`;
    const html = text(`${path}index.html`);
    const expected = `${origin}/${path}`;
    if (
      !html.includes(`lang="${prefix ? 'vi' : 'en'}"`) ||
      !html.includes(`rel="canonical" href="${expected}"`) ||
      !html.includes(`hreflang="en" href="${origin}/${route}"`) ||
      !html.includes(`hreflang="vi" href="${origin}/vi/${route}"`) ||
      !html.includes(`hreflang="x-default" href="${origin}/${route}"`) ||
      html.includes('noindex') ||
      !sitemap.includes(expected)
    )
      throw new Error(`Invalid SEO metadata for ${path || '/'}`);
  }
}
if (!text('robots.txt').includes(`Sitemap: ${origin}/sitemap-index.xml`))
  throw new Error('Production robots.txt is invalid');
if (sitemap.includes('/404') || sitemap.includes('/updates/'))
  throw new Error('Unexpected unpublished route in sitemap');
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) scan(file);
    else if (/\.(html|xml|js|json|txt)$/.test(file)) {
      const data = readFileSync(file, 'utf8');
      if (/localhost|example\.com|APEXVOID_HIDDEN_PRODUCT_SENTINEL/i.test(data))
        throw new Error(`Unexpected placeholder or private fixture in ${file}`);
    }
  }
}
scan('dist');
console.log('Production SEO and public artifact checks passed.');
