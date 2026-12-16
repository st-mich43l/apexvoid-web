// Screenshot baselines for the layout. They are only comparable when taken in
// the pinned Playwright container (scripts/visual.sh and the CI job), so run
// them there. Canvases are hidden: what the GPU draws differs by machine and is
// covered by singularity.spec.ts instead.
import { test, expect, type Page } from '@playwright/test';
import { useTheme } from './helpers';

const views = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
  small: { width: 320, height: 640 },
};

const pages = [
  ['home-en', '/', 'dark', 'desktop'],
  ['home-vi', '/vi/', 'light', 'desktop'],
  ['home-en', '/', 'light', 'mobile'],
  ['home-vi', '/vi/', 'dark', 'mobile'],
  ['products-en', '/products/', 'light', 'desktop'],
  ['products-vi', '/vi/products/', 'dark', 'mobile'],
  ['ledger-en', '/products/ledger/', 'dark', 'desktop'],
  ['photobooth-vi', '/vi/products/photobooth/', 'light', 'mobile'],
  ['fate-en', '/products/fate/', 'light', 'desktop'],
  ['trading-vi', '/vi/products/trading/', 'dark', 'desktop'],
  ['ledger-vi', '/vi/products/ledger/', 'light', 'tablet'],
  ['photobooth-en', '/products/photobooth/', 'dark', 'small'],
  ['portfolio-en', '/portfolio/', 'dark', 'desktop'],
  ['portfolio-vi', '/vi/portfolio/', 'light', 'mobile'],
  ['portfolio-vi', '/vi/portfolio/', 'dark', 'tablet'],
  ['about-vi', '/vi/about/', 'light', 'mobile'],
  ['contact-en', '/contact/', 'dark', 'desktop'],
  ['not-found-en', '/404.html', 'dark', 'mobile'],
] as const;

async function prepare(
  page: Page,
  path: string,
  theme: string,
  view: keyof typeof views,
) {
  await page.setViewportSize(views[view]);
  // Holds the galaxy and the product artwork in their finished state.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useTheme(page, theme);
  await page.goto(path);
  // The pause button settles once the still frame has been drawn.
  if (path === '/' || path === '/vi/')
    await expect(page.locator('apex-singularity[data-ready]')).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images, (image) => {
        image.loading = 'eager';
        return image.decode();
      }),
    );
  });
}

const options = {
  animations: 'disabled' as const,
  caret: 'hide' as const,
  // Not a mask: a mask is painted over whatever lies above the canvas too.
  stylePath: 'tests/e2e/visual.css',
  maxDiffPixelRatio: 0.001,
};

for (const [name, path, theme, view] of pages) {
  test(`${name} ${theme} ${view}`, async ({ page }) => {
    await prepare(page, path, theme, view);
    await expect(page).toHaveScreenshot(
      `${name}-${theme}-${view}.png`,
      options,
    );
  });
}

// The parts below the fold, which the page screenshots do not reach.
const sections = [
  ['showcase-en', '/', '.showcase', 'dark', 'desktop'],
  ['showcase-vi', '/vi/', '.showcase', 'light', 'mobile'],
  ['features-en', '/products/', '.features', 'light', 'tablet'],
  ['steps-en', '/products/photobooth/', '.experience', 'dark', 'desktop'],
  ['steps-vi', '/vi/products/fate/', '.experience', 'light', 'mobile'],
  [
    'engineering-en',
    '/portfolio/',
    '#engineering-title >> xpath=ancestor::section',
    'light',
    'desktop',
  ],
] as const;

for (const [name, path, selector, theme, view] of sections) {
  test(`${name} ${theme} ${view}`, async ({ page }) => {
    await prepare(page, path, theme, view);
    await expect(page.locator(selector)).toHaveScreenshot(
      `${name}-${theme}-${view}.png`,
      // The sticky header would be stitched into the middle of the section.
      { ...options, stylePath: [options.stylePath, 'tests/e2e/section.css'] },
    );
  });
}

test('products menu light desktop', async ({ page }) => {
  await prepare(page, '/', 'light', 'desktop');
  await page.getByRole('button', { name: 'Show products' }).click();
  await expect(page).toHaveScreenshot('menu-products.png', options);
});

test('mobile menu vi dark', async ({ page }) => {
  await prepare(page, '/vi/', 'dark', 'mobile');
  await page.locator('.menu-toggle').click();
  await expect(page).toHaveScreenshot('menu-mobile.png', options);
});

for (const [theme, view] of [
  ['light', 'mobile'],
  ['dark', 'desktop'],
] as const) {
  test(`footer vi ${theme} ${view}`, async ({ page }) => {
    await prepare(page, '/vi/', theme, view);
    await expect(page.locator('footer')).toHaveScreenshot(
      `footer-${theme}-${view}.png`,
      options,
    );
  });
}
