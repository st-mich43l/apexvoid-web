// Fails unless the site at a URL is serving the expected release correctly.
// An HTTP 200 alone is not enough: the previous release answers 200 too.
//
//   node scripts/verify-release.mjs --url https://apexvoid.net \
//     --version 1.2.3 --commit <sha>
//
// --site     public origin written into the pages (default: --url)
// --local    skip HTTPS redirect and HSTS, which the router provides
// --attempts, --delay   how long to wait for the new release to appear
import { appendFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    version: { type: 'string' },
    commit: { type: 'string' },
    site: { type: 'string' },
    local: { type: 'boolean', default: false },
    attempts: { type: 'string', default: '24' },
    delay: { type: 'string', default: '5000' },
  },
});
const { url, version, commit, local } = values;
if (!url || !version || !commit) {
  console.error('Usage: verify-release.mjs --url U --version V --commit SHA');
  process.exit(2);
}
const base = url.replace(/\/$/, '');
const site = (values.site ?? url).replace(/\/$/, '');
const slugs = ['fate', 'trading', 'ledger', 'photobooth'];
const english = [
  '/',
  '/products/',
  '/architecture/',
  ...slugs.map((slug) => `/products/${slug}/`),
  '/portfolio/',
  '/about/',
  '/contact/',
];
const routes = [...english, ...english.map((route) => `/vi${route}`)];

const get = (path, options = {}) =>
  fetch(path.startsWith('http') ? path : base + path, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
    ...options,
  });

/** Waits for the expected release; a stale or wrong one is a failure. */
async function identity() {
  let seen = 'no answer';
  for (let attempt = 1; attempt <= Number(values.attempts); attempt++) {
    try {
      // The query defeats any cache that ignores the no-store header.
      const response = await get(`/version.json?at=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (response.status === 200) {
        const release = await response.json();
        seen = `version ${release.version}, commit ${release.commit}`;
        if (release.version === version && release.commit === commit)
          return response.headers;
      } else seen = `HTTP ${response.status}`;
    } catch (error) {
      seen = error.message;
    }
    if (attempt < Number(values.attempts))
      await new Promise((done) => setTimeout(done, Number(values.delay)));
  }
  throw new Error(
    `${base} is not serving version ${version}, commit ${commit}; last saw ${seen}`,
  );
}

const failures = [];
function check(condition, message) {
  if (!condition) failures.push(message);
}
const header = (response, name) => response.headers.get(name) ?? '';

async function pages() {
  for (const route of routes) {
    const response = await get(route);
    check(response.status === 200, `${route} returned ${response.status}`);
    check(
      header(response, 'content-type').startsWith('text/html'),
      `${route} is not HTML`,
    );
    check(
      header(response, 'cache-control').includes('no-cache'),
      `${route} may be served stale: Cache-Control is not no-cache`,
    );
    const html = await response.text();
    // The drawings are server rendered; a route without them is not released.
    if (/\/(architecture|products\/[a-z]+)\/$/.test(route))
      check(
        html.includes('id="architecture-') && html.includes('class="arch-svg'),
        `${route} has no architecture drawing`,
      );
  }
  for (const [path, text] of [
    ['/nonexistent-release-check/', 'Signal lost'],
    ['/vi/nonexistent-release-check/', 'Mất tín hiệu'],
  ]) {
    const response = await get(path);
    check(response.status === 404, `${path} returned ${response.status}`);
    check(
      (await response.text()).includes(text),
      `${path} is not the 404 page`,
    );
  }
  // A redirect must never name the container's own scheme or port.
  const slash = await get('/products');
  check(slash.status === 301, `/products returned ${slash.status}`);
  const target = header(slash, 'location');
  check(
    target === '/products/' || target === `${site}/products/`,
    `/products redirects to ${target}`,
  );
}

async function headers() {
  const response = await get('/');
  const html = await response.text();
  check(
    header(response, 'content-security-policy').includes("default-src 'self'"),
    'Missing Content-Security-Policy',
  );
  for (const [name, value] of [
    ['x-content-type-options', 'nosniff'],
    ['x-frame-options', 'DENY'],
    ['referrer-policy', 'strict-origin-when-cross-origin'],
    ['permissions-policy', 'camera=()'],
    ...(local ? [] : [['strict-transport-security', 'max-age=']]),
  ])
    check(
      header(response, name).includes(value),
      `${name} is "${header(response, name)}"`,
    );
  check(
    html.includes(`rel="canonical" href="${site}/"`),
    `Homepage canonical is not ${site}/`,
  );
  check(!html.includes('noindex'), 'Homepage is marked noindex');

  const assets = [...html.matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)].map(
    (match) => match[1],
  );
  check(
    assets.some((asset) => asset.endsWith('.css')) &&
      assets.some((asset) => asset.endsWith('.js')),
    'Homepage references no stylesheet or script',
  );
  for (const [path, type] of [
    ...assets.map((asset) => [
      asset,
      asset.endsWith('.css') ? 'text/css' : 'javascript',
    ]),
    ['/fonts/geist-latin-wght-normal.woff2', 'font/woff2'],
    ['/favicon.svg', 'image/svg+xml'],
    ['/brand/og-image.png', 'image/png'],
  ]) {
    const asset = await get(path, { headers: { 'Accept-Encoding': 'gzip' } });
    check(asset.status === 200, `${path} returned ${asset.status}`);
    check(
      header(asset, 'content-type').includes(type),
      `${path} is ${header(asset, 'content-type')}, not ${type}`,
    );
    if (path.startsWith('/_astro/')) {
      check(
        header(asset, 'cache-control').includes('immutable'),
        `${path} is not cached immutably`,
      );
      check(
        header(asset, 'content-encoding') === 'gzip',
        `${path} is not compressed`,
      );
    }
    await asset.arrayBuffer();
  }

  const robots = await (await get('/robots.txt')).text();
  check(
    robots.includes(`Sitemap: ${site}/sitemap-index.xml`),
    'robots.txt does not name the production sitemap',
  );
  const sitemap = await get('/sitemap-index.xml');
  check(sitemap.status === 200, `Sitemap returned ${sitemap.status}`);
}

async function redirect() {
  if (local) return;
  const response = await get(`${base.replace(/^https:/, 'http:')}/`);
  check(
    [301, 308].includes(response.status) &&
      header(response, 'location').startsWith(`${base}/`),
    `HTTP does not redirect to HTTPS: ${response.status} ${header(response, 'location')}`,
  );
}

function report(lines) {
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Release verification\n\n${lines.join('\n')}\n`,
    );
}

try {
  const metadata = await identity();
  check(
    (metadata.get('cache-control') ?? '').includes('no-store'),
    'version.json is cacheable',
  );
  await pages();
  await headers();
  await redirect();
} catch (error) {
  failures.push(error.message);
}
if (failures.length) {
  report(failures.map((failure) => `- FAIL: ${failure}`));
  process.exit(1);
}
report([
  `- PASS: ${base} serves version ${version}, commit ${commit}`,
  `- PASS: ${routes.length} routes, 404s, redirects, headers, assets and SEO files`,
]);
