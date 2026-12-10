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
test('all public routes load and render images in both themes', async ({
  browser,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  const themes = ['dark', 'light'] as const;
  for (const theme of themes) {
    const context = await browser.newContext({ colorScheme: theme });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(
      (value) => localStorage.setItem('apexvoid-theme', value),
      theme,
    );
    for (const path of routes) {
      const response = await page.goto(path);
      expect(response?.status(), `${theme} ${path}`).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator('h1')).toBeVisible();
      for (const image of await page.locator('img').all()) {
        await image.evaluate((img: HTMLImageElement) => {
          img.loading = 'eager';
        });
        await expect
          .poll(() =>
            image.evaluate(
              (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
            ),
          )
          .toBe(true);
      }
    }
    await context.close();
  }
  expect(errors).toEqual([]);
});

test('representative pages pass axe in both themes and languages', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/');
  const checks = [
    ['dark', '/', 'dark'],
    ['dark', '/products/photobooth/', 'dark'],
    ['dark', '/vi/about/', 'dark'],
    ['dark', '/404.html', 'dark'],
    ['light', '/', 'light'],
    ['light', '/products/photobooth/', 'light'],
    ['light', '/vi/about/', 'light'],
    ['light', '/404.html', 'light'],
  ] as const;
  for (const [theme, path, preference] of checks) {
    await page.evaluate(
      (value) => localStorage.setItem('apexvoid-theme', value),
      preference,
    );
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    expect(
      (await new AxeBuilder({ page }).analyze()).violations,
      `${theme} ${path}`,
    ).toEqual([]);
  }
});

test('local type families and Vietnamese subsets load', async ({ page }) => {
  await page.goto('/vi/');
  const available = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('500 60px "Space Grotesk"', 'Đường chân trời'),
      document.fonts.load('400 16px "Be Vietnam Pro"', 'Công nghệ Việt Nam'),
      document.fonts.load('400 12px "JetBrains Mono"', 'SẢN PHẨM'),
    ]);
    return {
      families: Array.from(
        new Set(Array.from(document.fonts, (font) => font.family)),
      ),
      heading: getComputedStyle(document.querySelector('h1')!).fontFamily,
      body: getComputedStyle(document.body).fontFamily,
    };
  });
  expect(available.families).toContain('Space Grotesk');
  expect(available.families).toContain('Be Vietnam Pro');
  expect(available.families).toContain('JetBrains Mono');
  expect(available.heading).toContain('Space Grotesk');
  expect(available.body).toContain('Be Vietnam Pro');
});

test('theme preference persists and follows system changes', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: /cosmic dawn/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme-preference',
    'light',
  );
  await page.goto('/vi/products/photobooth/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'light' });
  await page
    .getByRole('button', {
      name: /follow system theme|theo giao diện thiết bị/i,
    })
    .click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme-preference',
    'system',
  );
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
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
  await page.goto('/');
  for (const theme of ['dark', 'light']) {
    await page.evaluate(
      (value) => localStorage.setItem('apexvoid-theme', value),
      theme,
    );
    for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      for (const path of routes) {
        await page.goto(path);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${theme} ${width} ${path}`,
        ).toBe(true);
      }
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
