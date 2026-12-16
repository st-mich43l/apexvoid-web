// Fails when what the homepage downloads grows past its budget. Sizes come
// from the built files, compressed as Nginx compresses them, so the result is
// the same on every machine. Run after a production build.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const file = (path) => readFileSync(`dist${path}`);
const compressed = (path) => gzipSync(file(path), { level: 6 }).length;

// Bytes, with headroom above the measured sizes. Raise one deliberately, with
// the reason in the commit that does it. docs/performance.md records them.
const budgets = {
  document: 14_000,
  stylesheets: 8_000,
  scripts: 21_000,
  fonts: 66_000,
  images: 100_000,
  total: 180_000,
};

// The founder page adds its own sheet to the shared one, and has no artwork or
// galaxy, so it is well under the other limits.
const founderBudgets = { ...budgets, stylesheets: 9_000 };

// The architecture page is its drawings: three of them, each at two widths, as
// inline SVG and text. No images, no galaxy and no framework.
const architectureBudgets = {
  ...budgets,
  document: 24_000,
  stylesheets: 10_000,
};

/**
 * The width counted for a responsive image: what a 390px phone at a density of
 * two, or a wide screen at a density of one and a half, asks for.
 */
const counted = 960;

function candidate(srcset) {
  const files = srcset
    .split(',')
    .map((entry) => entry.trim().split(/\s+/))
    .map(([path, width]) => ({ path, width: Number.parseInt(width, 10) || 0 }))
    .sort((a, b) => a.width - b.width);
  return (files.find((entry) => entry.width >= counted) ?? files.at(-1)).path;
}

let failed = false;
for (const page of [
  '/index.html',
  '/vi/index.html',
  '/portfolio/index.html',
  '/vi/portfolio/index.html',
  '/architecture/index.html',
  '/vi/architecture/index.html',
]) {
  const html = file(page).toString();
  const referenced = (pattern) => [
    ...new Set([...html.matchAll(pattern)].map((match) => match[1])),
  ];
  const sum = (paths, size) => paths.reduce((all, path) => all + size(path), 0);
  // What a browser that reads AVIF fetches. Lazy images count too: browsers
  // fetch the ones near the viewport while the page loads.
  const images = [
    ...new Set(
      // Hand-written pictures put `type` first; Astro's puts `srcset` first.
      referenced(/(<source\b[^>]*type="image\/avif"[^>]*>)/g).map((tag) =>
        candidate(tag.match(/\bsrcset="([^"]+)"/)[1]),
      ),
    ),
  ];
  const pictures = html.match(/<picture/g)?.length ?? 0;
  if (pictures && !images.length)
    throw new Error(`${page} has pictures that this check cannot read`);
  const sizes = {
    document: compressed(page),
    stylesheets: sum(referenced(/href="(\/_astro\/[^"]+\.css)"/g), compressed),
    scripts: sum(referenced(/src="(\/_astro\/[^"]+\.js)"/g), compressed),
    // Every subset a page of this language can ask for; already compressed.
    fonts: sum(
      [
        '/fonts/geist-latin-wght-normal.woff2',
        ...(page.startsWith('/vi')
          ? ['/fonts/geist-vietnamese-wght-normal.woff2']
          : []),
      ],
      (path) => file(path).length,
    ),
    images: sum(images, (path) => file(path).length),
  };
  sizes.total = Object.values(sizes).reduce((a, b) => a + b, 0);
  for (const [name, size] of Object.entries(sizes)) {
    const limit = (
      page.includes('/portfolio/')
        ? founderBudgets
        : page.includes('/architecture/')
          ? architectureBudgets
          : budgets
    )[name];
    const over = size > limit;
    failed ||= over;
    console.log(
      `${over ? 'OVER' : 'ok  '} ${page} ${name}: ${size} of ${limit} bytes`,
    );
  }
}
if (failed) process.exit(1);
