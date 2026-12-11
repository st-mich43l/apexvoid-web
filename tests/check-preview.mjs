// A build without SITE_ENV=production must not be indexable or name a site.
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

// Inside the project: Astro cannot move its output across file systems.
mkdirSync('.astro', { recursive: true });
const out = mkdtempSync(resolve('.astro', 'preview-check-'));
try {
  const build = spawnSync(
    process.execPath,
    [resolve('node_modules/astro/bin/astro.mjs'), 'build', '--outDir', out],
    {
      encoding: 'utf8',
      // A stray production address must not leak into a preview.
      env: {
        ...process.env,
        SITE_ENV: 'preview',
        SITE_URL: 'https://apexvoid.net',
      },
    },
  );
  if (build.status !== 0)
    throw new Error(`Preview build failed: ${build.stderr || build.stdout}`);
  const pages = readdirSync(out, { recursive: true, encoding: 'utf8' });
  if (pages.some((page) => page.startsWith('sitemap')))
    throw new Error('A preview build has a sitemap');
  if (readFileSync(join(out, 'robots.txt'), 'utf8').includes('Allow: /'))
    throw new Error('A preview robots.txt allows crawling');
  for (const page of pages.filter((name) => name.endsWith('.html'))) {
    const html = readFileSync(join(out, page), 'utf8');
    if (
      !html.includes('content="noindex, nofollow"') ||
      /rel="canonical"|hreflang="x-default"|og:url|og:image|ld\+json/.test(html)
    )
      throw new Error(`Preview page ${page} is indexable or names a site`);
  }
  console.log('Preview build is not indexable.');
} finally {
  rmSync(out, { recursive: true, force: true });
}
