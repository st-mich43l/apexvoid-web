import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
if (!existsSync('dist/favicon.svg'))
  throw new Error('Missing ApexVoid favicon');
for (const asset of [
  'brand/apexvoid-mark.svg',
  'brand/apexvoid-mark-light.svg',
  'brand/apexvoid-mark-dark.svg',
  'brand/apexvoid-mark-simple.svg',
  'brand/apexvoid-logo-horizontal-dark.svg',
  'brand/apexvoid-logo-horizontal-light.svg',
  'brand/apexvoid-logo-stacked.svg',
  'brand/apexvoid-mark-monochrome.svg',
  'brand/og-image.png',
  'brand/brand-presentation.png',
  'brand/concept-singularity.svg',
  'brand/concept-eclipse.svg',
  'brand/concept-apex-horizon.svg',
  'images/products/photobooth/studio-dashboard.avif',
  'images/products/photobooth/studio-camera.avif',
  'images/products/photobooth/booth-welcome.avif',
  'fonts/geist-latin-wght-normal.woff2',
  'fonts/geist-vietnamese-wght-normal.woff2',
  'fonts/geist-mono-latin-wght-normal.woff2',
  'fonts/geist-mono-vietnamese-wght-normal.woff2',
  'fonts/OFL-Geist.txt',
  'fonts/OFL-Geist-Mono.txt',
]) {
  if (!existsSync(`dist/${asset}`))
    throw new Error(`Missing brand asset: ${asset}`);
}
if (
  !text('index.html').includes(`${origin}/brand/og-image.png`) ||
  !text('index.html').includes('href="/favicon.svg"') ||
  !text('index.html').includes('Beyond the known.') ||
  !text('products/photobooth/index.html').includes(
    'Demo mode, simulated camera',
  ) ||
  !text('index.html').includes("const key = 'apexvoid-theme'") ||
  !text('index.html').includes('localStorage.getItem(key)') ||
  text('products/photobooth/index.html').includes('photobooth-frames.webp')
)
  throw new Error('Branded theme or social metadata is missing or stale');
if (sitemap.includes('/404') || sitemap.includes('/updates/'))
  throw new Error('Unexpected unpublished route in sitemap');
if (
  existsSync('dist/brand/singularity-hero.avif') ||
  existsSync('dist/brand/singularity-hero.webp') ||
  text('index.html').includes('singularity-hero')
)
  throw new Error('Static hero artwork must not be shipped');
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
