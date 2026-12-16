import { test, expect } from '@playwright/test';
import { founder } from '../../src/data/founder';
import { products, visibleProducts } from '../../src/data/products';
import { collectErrors } from './helpers';

const list = visibleProducts(products);

for (const [prefix, locale, label, name] of [
  ['', 'en', 'Portfolio', founder.identity.displayName],
  ['/vi', 'vi', 'Hồ sơ', founder.identity.vietnameseName],
] as const) {
  test(`founder page shows the snapshot: ${locale}`, async ({ page }) => {
    const errors = collectErrors(page);
    const origins = new Set<string>();
    page.on('request', (request) => origins.add(new URL(request.url()).origin));
    await page.goto(`${prefix}/portfolio/`);
    const entry = founder.localized[locale];

    await expect(page.locator('h1')).toHaveText(new RegExp(name));
    await expect(page.locator('.founder-role')).toContainText(entry.headline);
    await expect(
      page.locator('.founder-hero a.button.primary'),
    ).toHaveAttribute('href', entry.profileUrl);
    await expect(
      page.locator('.founder-hero a.button.secondary'),
    ).toHaveAttribute('href', 'https://github.com/st-mich43l');
    await expect(page.locator('.founder-portrait img')).toHaveAttribute(
      'alt',
      /\S/,
    );
    await expect(page.locator('.founder-impact strong')).toHaveText(
      founder.metrics.map((metric) => metric.display[locale]),
    );
    await expect(page.locator('.founder-projects h3')).toHaveText(
      founder.featuredProjects.map((project) => project.name[locale]),
    );
    for (const project of founder.featuredProjects)
      await expect(
        page.locator(`[data-project="${project.id}"] .founder-links a`).first(),
      ).toHaveAttribute('href', project.url[locale]);
    await expect(page.locator('.founder-capabilities h3')).toHaveText(
      founder.capabilities.map((item) => item.name[locale]),
    );
    expect(
      await page
        .locator('.founder-products a')
        .evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
    ).toEqual(list.map((product) => `${prefix}/products/${product.slug}/`));
    await expect(page.locator('.crumbs [aria-current="page"]')).toHaveText(
      label,
    );
    await expect(page.locator('iframe')).toHaveCount(0);
    // Nothing is fetched from the portfolio, or from anywhere else.
    expect([...origins]).toEqual([new URL(page.url()).origin]);
    expect(errors).toEqual([]);
  });

  test(`Portfolio is in the header and footer: ${locale}`, async ({ page }) => {
    await page.goto(`${prefix}/`);
    const top = page.locator('#navigation > ul > li > a');
    expect(
      (
        await top.evaluateAll((a) => a.map((x) => x.getAttribute('href')))
      ).slice(0, 3),
    ).toEqual([`${prefix}/`, `${prefix}/products/`, `${prefix}/portfolio/`]);
    await top.filter({ hasText: label }).click();
    await expect(page).toHaveURL(`${prefix}/portfolio/`);
    await expect(top.filter({ hasText: label })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(
      page.locator(`footer a[href="${prefix}/portfolio/"]`),
    ).toHaveText(label);
  });
}

test('About and the homepage point to the founder page', async ({ page }) => {
  for (const prefix of ['', '/vi'])
    for (const path of ['/', '/about/']) {
      await page.goto(`${prefix}${path}`);
      await expect(
        page.locator(`main a[href="${prefix}/portfolio/"]`),
      ).toHaveCount(1);
    }
});

test('the language switch and the theme stay on the page', async ({ page }) => {
  await page.goto('/portfolio/');
  await page.locator('.locale-switch a[hreflang="vi"]').click();
  await expect(page).toHaveURL('/vi/portfolio/');
  for (const theme of ['light', 'dark']) {
    await page.locator(`[data-theme-choice="${theme}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
});

test('the mobile menu opens the founder page by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.menu-toggle').press('Enter');
  const link = page.locator('#navigation a[href="/portfolio/"]');
  await link.focus();
  await link.press('Enter');
  await expect(page).toHaveURL('/portfolio/');
});
