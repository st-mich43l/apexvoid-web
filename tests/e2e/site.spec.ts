import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('public routes and navigation work without browser errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of ['/', '/products/', '/about/', '/contact/']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Products' })
    .click();
  await expect(page).toHaveURL(/products/);
  await expect(
    page.getByRole('heading', { name: 'ApexVoid Studio' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test('mobile menu works with keyboard and layouts do not overflow', async ({
  page,
}) => {
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/products/', '/about/', '/contact/']) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: /menu/i });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});
test('missing pages return 404', async ({ page }) => {
  const response = await page.goto('/missing-page/');
  expect(response?.status()).toBe(404);
  await page.goto('/404.html');
  await expect(
    page.getByRole('heading', { name: /off the map/i }),
  ).toBeVisible();
  await page.getByRole('link', { name: /return home/i }).click();
  await expect(page).toHaveURL('/');
});
