// Fails when what the homepage downloads grows past its budget. Sizes come
// from the built files, compressed as Nginx compresses them, so the result is
// the same on every machine. Run after a production build.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const file = (path) => readFileSync(`dist${path}`);
const compressed = (path) => gzipSync(file(path), { level: 6 }).length;

// Bytes, 15 to 40 per cent above the sizes at 1.11.0. Raise one deliberately,
// with the reason in the commit that does it.
const budgets = {
  document: 14_000,
  stylesheets: 8_000,
  scripts: 21_000,
  fonts: 66_000,
  images: 36_000,
  total: 120_000,
};

let failed = false;
for (const page of ['/index.html', '/vi/index.html']) {
  const html = file(page).toString();
  const referenced = (pattern) => [
    ...new Set([...html.matchAll(pattern)].map((match) => match[1])),
  ];
  const sum = (paths, size) => paths.reduce((all, path) => all + size(path), 0);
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
    // What a browser that reads AVIF fetches.
    images: sum(
      referenced(/srcset="(\/images\/[^" ]+\.avif)"/g),
      (path) => file(path).length,
    ),
  };
  sizes.total = Object.values(sizes).reduce((a, b) => a + b, 0);
  for (const [name, size] of Object.entries(sizes)) {
    const over = size > budgets[name];
    failed ||= over;
    console.log(
      `${over ? 'OVER' : 'ok  '} ${page} ${name}: ${size} of ${budgets[name]} bytes`,
    );
  }
}
if (failed) process.exit(1);
