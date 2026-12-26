import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const origin = 'https://apexvoid.net';
const slugs = ['fate', 'trading', 'ledger', 'photobooth'];
const routes = [
  '',
  'products/',
  'architecture/',
  'portfolio/',
  ...slugs.map((slug) => `products/${slug}/`),
  'about/',
  'contact/',
];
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
const release = JSON.parse(text('version.json'));
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
if (
  release.version !== manifest.version ||
  release.name !== manifest.name ||
  Object.keys(release).join() !== 'name,version,commit,builtAt'
)
  throw new Error('Release metadata does not match package.json');

// The consumer keeps a local, byte-for-byte AVDS snapshot. Validate its own
// manifest and preserve the official mark geometry maintained by the Web repo.
const avdsRoot = 'src/styles/vendor/avds/0.1.0';
const avds = JSON.parse(readFileSync(join(avdsRoot, 'manifest.json'), 'utf8'));
const tokens = JSON.parse(readFileSync(join(avdsRoot, 'tokens.json'), 'utf8'));
const avdsFiles = {
  'exports/tokens.css': `${avdsRoot}/tokens.css`,
  'exports/tokens.json': `${avdsRoot}/tokens.json`,
  'brand/exports/apexvoid-mark.svg': `${avdsRoot}/apexvoid-mark.svg`,
};
if (
  avds.name !== '@apexvoid/design-system' ||
  avds.version !== '0.1.0' ||
  tokens.$schemaVersion !== avds.schemaVersion ||
  Object.keys(avds.files).sort().join() !== Object.keys(avdsFiles).sort().join()
)
  throw new Error('AVDS snapshot manifest or token schema is invalid');
for (const [artifact, path] of Object.entries(avdsFiles)) {
  const sha256 = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (sha256 !== avds.files[artifact])
    throw new Error(`AVDS artifact checksum mismatch: ${artifact}`);
}
const markSource = readFileSync('src/lib/brand/mark.ts', 'utf8');
const markSvg = readFileSync(`${avdsRoot}/apexvoid-mark.svg`, 'utf8');
const canonicalViewBox = markSource.match(/MARK_VIEW_BOX = '([^']+)'/)?.[1];
const canonicalPath = markSource.match(/MARK_PATH =\s*'([^']+)'/s)?.[1];
if (
  !canonicalViewBox ||
  !canonicalPath ||
  !markSvg.includes(`viewBox="${canonicalViewBox}"`) ||
  !markSvg.includes(`d="${canonicalPath}"`)
)
  throw new Error(
    'AVDS brand export diverges from the approved Web mark geometry',
  );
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
    'Demo with a simulated camera',
  ) ||
  !text('index.html').includes("const key = 'apexvoid-theme'") ||
  !text('index.html').includes('localStorage.getItem(key)')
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
// Every product image a page names is in the build, and none is an original.
for (const prefix of ['', 'vi/']) {
  for (const route of [
    '',
    'products/',
    ...slugs.map((s) => `products/${s}/`),
  ]) {
    const html = text(`${prefix}${route}index.html`);
    const images = html.match(/\/images\/products\/[^"\s,]+/g) ?? [];
    if (!images.length)
      throw new Error(`No product imagery on ${prefix}${route || '/'}`);
    for (const image of images)
      if (!/\.(avif|webp)$/.test(image) || !existsSync(`dist${image}`))
        throw new Error(`Bad product image on ${prefix}${route}: ${image}`);
  }
}
// Each drawing is published once, on the page that owns it.
const drawings = {
  '': [],
  'architecture/': ['ecosystem', 'infrastructure', 'delivery', 'portfolio'],
  'products/fate/': ['fate'],
  'products/trading/': ['trading-system', 'trading-lifecycle'],
  'products/ledger/': ['ledger', 'ledger-bank-sync'],
  'products/photobooth/': ['photobooth'],
};
for (const prefix of ['', 'vi/']) {
  for (const [route, expected] of Object.entries(drawings)) {
    const html = text(`${prefix}${route}index.html`);
    const found = [...html.matchAll(/id="architecture-([a-z-]+?)"/g)]
      .map((match) => match[1])
      .filter((id) => !id.endsWith('-title'));
    if (found.join() !== expected.join())
      throw new Error(
        `${prefix}${route || '/'} shows [${found}] instead of [${expected}]`,
      );
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    if (new Set(ids).size !== ids.length)
      throw new Error(`Duplicate document ids on ${prefix}${route || '/'}`);
    for (const [, ref] of html.matchAll(/url\(#([^)"]+)\)/g))
      if (!ids.includes(ref))
        throw new Error(`Missing marker ${ref} on ${prefix}${route || '/'}`);
    // Path data is full of dotted numbers; only the rest can hold an address.
    if (
      expected.length &&
      /(?<![\d.])(\d{1,3}\.){3}\d{1,3}(?![\d.])/.test(
        html.replace(/\sd="[^"]*"/g, ''),
      )
    )
      throw new Error(`Network address on ${prefix}${route}`);
  }
}
const titles = new Set();
const descriptions = new Set();
for (const prefix of ['', 'vi/']) {
  for (const slug of slugs) {
    const html = text(`${prefix}products/${slug}/index.html`);
    titles.add(html.match(/<title>([^<]+)</)?.[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)?.[1]);
    if (
      !html.includes('"@type":"BreadcrumbList"') ||
      /"@type":"(AggregateRating|Review|Offer)"/.test(html)
    )
      throw new Error(`Invalid structured data for ${prefix}${slug}`);
  }
  const home = text(`${prefix}index.html`);
  const footer = home.slice(home.indexOf('<footer'));
  for (const slug of slugs) {
    const action = slug === 'trading' ? 'knowledge-base' : '';
    const target = slug === 'photobooth' ? `download/` : action;
    const locale = slug === 'photobooth' ? prefix : '';
    if (
      !home.includes(
        `href="https://${slug}.apexvoid.net/${locale}${target}"`,
      ) ||
      !footer.includes(`href="/${prefix}products/${slug}/"`)
    )
      throw new Error(`${prefix || 'en'} homepage is missing ${slug}`);
  }
}
if (titles.size !== slugs.length * 2 || descriptions.size !== slugs.length * 2)
  throw new Error('Product titles and descriptions must be unique');
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) scan(file);
    else if (/\.(html|xml|js|json|txt)$/.test(file)) {
      const data = readFileSync(file, 'utf8');
      if (/localhost|example\.com|APEXVOID_HIDDEN_PRODUCT_SENTINEL/i.test(data))
        throw new Error(`Unexpected placeholder or private fixture in ${file}`);
      // The founder page is built from an allowlist; hold the output to it.
      if (/TopCV|resume\.pdf|(?<![\d./])(?:\+84|0)\d{9}(?!\d)/i.test(data))
        throw new Error(`Private résumé detail in ${file}`);
      for (const [address] of data.matchAll(
        /[\w.+-]+@[\w-]+\.(?:com|net|pro)/g,
      ))
        if (address !== 'admin@apexvoid.net')
          throw new Error(`Unapproved email address in ${file}`);
    }
  }
}
scan('dist');
console.log('Production SEO and public artifact checks passed.');
