/** Review captures. Run with `pnpm test:visual` after a production build. */
import { test, type Browser } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { ready, seek, slugs } from './helpers';

const output = 'docs/visual-qa/after/1.6.0';
const sizes = {
  desktop: { width: 1920, height: 1080 },
  laptop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
  small: { width: 320, height: 693 },
};
type Size = keyof typeof sizes;
type Theme = 'dark' | 'light';
type Target = 'page' | 'ecosystem' | 'footer' | 'menu';
/** name, route, size, theme, what to capture */
type Shot = [string, string, Size, Theme, Target];

const shots: Shot[] = [
  ['home', '/', 'desktop', 'dark', 'page'],
  ['home', '/', 'desktop', 'light', 'page'],
  ['ecosystem', '/', 'laptop', 'dark', 'ecosystem'],
  ['ecosystem', '/', 'laptop', 'light', 'ecosystem'],
  ['ecosystem-vi', '/vi/', 'laptop', 'dark', 'ecosystem'],
  ['ecosystem-vi', '/vi/', 'tablet', 'light', 'ecosystem'],
  ['ecosystem-vi', '/vi/', 'mobile', 'dark', 'ecosystem'],
  ['ecosystem', '/', 'mobile', 'light', 'ecosystem'],
  ['ecosystem', '/', 'small', 'light', 'ecosystem'],
  ['products', '/products/', 'laptop', 'dark', 'page'],
  ['products', '/products/', 'laptop', 'light', 'page'],
  ['products', '/products/', 'tablet', 'dark', 'page'],
  ['products-vi', '/vi/products/', 'small', 'dark', 'page'],
  ...slugs.flatMap((slug): Shot[] => [
    [slug, `/products/${slug}/`, 'laptop', 'dark', 'page'],
    [slug, `/products/${slug}/`, 'laptop', 'light', 'page'],
    [`${slug}-vi`, `/vi/products/${slug}/`, 'mobile', 'light', 'page'],
  ]),
  ['menu', '/', 'laptop', 'dark', 'menu'],
  ['menu-vi', '/vi/', 'laptop', 'light', 'menu'],
  ['menu-vi', '/vi/', 'mobile', 'dark', 'menu'],
  ['menu', '/', 'small', 'light', 'menu'],
  ['footer', '/', 'laptop', 'dark', 'footer'],
  ['footer-vi', '/vi/', 'laptop', 'light', 'footer'],
  ['footer-vi', '/vi/', 'mobile', 'dark', 'footer'],
  ['footer', '/', 'mobile', 'light', 'footer'],
];

async function capture(
  browser: Browser,
  [name, route, size, theme, target]: Shot,
) {
  const viewport = sizes[size];
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: viewport.width < 600 ? 1.5 : 1,
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(route);
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const image of document.images) {
      image.loading = 'eager';
      await image.decode().catch(() => {});
    }
  });
  if (route === '/' || route === '/vi/') {
    await ready(page);
    await seek(page, 12, viewport.width < 600 ? 'balanced' : 'high');
  }
  const options = {
    path: `${output}/${name}-${size}-${theme}.jpg`,
    type: 'jpeg' as const,
    quality: 78,
  };
  // The sticky header and skip link must not cover element captures.
  const style = '.header { position: static } .skip { visibility: hidden }';
  if (target === 'menu') {
    await page
      .locator(viewport.width < 761 ? '.menu-toggle' : '.submenu-toggle')
      .click();
    await page.screenshot(options);
  } else if (target === 'page') {
    await page.screenshot({ ...options, fullPage: true });
  } else {
    await page
      .locator(target === 'footer' ? 'footer' : '.ecosystem')
      .screenshot({ ...options, style });
  }
  await context.close();
}

test.skip(!process.env.CAPTURE_VISUALS, 'capture only on request');
test.beforeAll(() => mkdirSync(output, { recursive: true }));

for (const shot of shots) {
  const [name, , size, theme] = shot;
  test(`capture ${name} ${size} ${theme}`, async ({ browser }) => {
    await capture(browser, shot);
  });
}
