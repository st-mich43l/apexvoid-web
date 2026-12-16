// The behaviour that differs between engines, run in Chromium, Firefox and
// WebKit. It is not a substitute for a real phone.
import { test, expect } from '@playwright/test';
import { collectErrors, publicRoutes, themes } from './helpers';

test('every public page renders without script errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of publicRoutes) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('the hero draws the black hole or shows its fallback', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/');
  // Which one depends on the engine's WebGL support on this machine.
  await expect(
    page
      .locator(
        'apex-singularity[data-ready] canvas, apex-singularity .fallback',
      )
      .first(),
  ).toBeVisible();
  await expect(page.locator('h1')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const scheme of themes) {
  test(`the ${scheme} system theme applies, and a choice persists`, async ({
    page,
  }) => {
    const other = scheme === 'dark' ? 'light' : 'dark';
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
    await page.locator(`[data-theme-choice="${other}"]`).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', other);
  });
}

test('an architecture diagram draws, fits and expands', async ({ page }) => {
  const errors = collectErrors(page);
  for (const [width, layout] of [
    [1440, 'wide'],
    [320, 'narrow'],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/architecture/');
    const drawing = page.locator(`#architecture-ecosystem .arch-${layout}`);
    await expect(drawing).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
      layout,
    ).toBe(0);
  }
  await page.setViewportSize({ width: 1440, height: 800 });
  const diagram = page.locator('#architecture-ecosystem');
  await diagram.getByRole('button', { name: 'Expand diagram' }).click();
  await expect(diagram.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(diagram.locator('dialog')).toBeHidden();
  expect(errors).toEqual([]);
});

test('switching language keeps the route', async ({ page }) => {
  await page.goto('/products/ledger/?ref=a#main');
  await page
    .locator('.locale-switch')
    .getByRole('link', { name: 'VI' })
    .click();
  await expect(page).toHaveURL(/\/vi\/products\/ledger\/\?ref=a#main$/);
});

test('the mobile menu opens, closes and nothing overflows at 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 693 });
  for (const path of ['/', '/vi/', '/vi/products/photobooth/']) {
    await page.goto(path);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
      path,
    ).toBe(0);
  }
  const menu = page.locator('.menu-toggle');
  await menu.click();
  await expect(page.locator('#navigation')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#navigation')).toBeHidden();
  await expect(menu).toBeFocused();
});
