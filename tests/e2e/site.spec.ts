import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const routes = [
  '/',
  '/products/',
  '/products/photobooth/',
  '/about/',
  '/contact/',
  '/vi/',
  '/vi/products/',
  '/vi/products/photobooth/',
  '/vi/about/',
  '/vi/contact/',
];
test('all public routes load without errors and pass accessibility checks', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of routes) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations, path).toEqual(
      [],
    );
    for (const image of await page.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
  }
  expect(errors).toEqual([]);
});
test('language switching preserves path, query and fragment', async ({
  page,
}) => {
  await page.goto('/products/photobooth/?ref=menu#main');
  await page
    .locator('.locale-switch')
    .getByRole('link', { name: 'VI' })
    .click();
  await expect(page).toHaveURL(/\/vi\/products\/photobooth\/\?ref=menu#main$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await page
    .locator('.locale-switch')
    .getByRole('link', { name: 'EN' })
    .click();
  await expect(page).toHaveURL(/\/products\/photobooth\/\?ref=menu#main$/);
  await expect(
    page.getByRole('link', { name: /official website/i }),
  ).toHaveAttribute('href', 'https://photobooth.apexvoid.net/');
});
test('responsive layouts and mobile keyboard navigation', async ({ page }) => {
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of routes) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${width} ${path}`,
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/vi/');
  const menu = page.getByRole('button', { name: /menu/i });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});
test('unknown pages return 404 and the error page links home', async ({
  page,
}) => {
  expect((await page.goto('/missing-page/'))?.status()).toBe(404);
  await page.goto('/404.html');
  await expect(
    page.getByRole('heading', { name: /off the map/i }),
  ).toBeVisible();
  await page.getByRole('link', { name: /return home/i }).click();
  await expect(page).toHaveURL('/');
});

test('published internal links resolve', async ({ page }) => {
  const paths = new Set<string>();
  for (const route of routes) {
    await page.goto(route);
    for (const href of await page
      .locator('a[href^="/"]')
      .evaluateAll((links) =>
        links.map((link) => (link as HTMLAnchorElement).getAttribute('href')!),
      ))
      paths.add(href.split('#')[0].split('?')[0]);
  }
  for (const path of paths)
    expect((await page.request.get(path)).status(), path).toBe(200);
});
