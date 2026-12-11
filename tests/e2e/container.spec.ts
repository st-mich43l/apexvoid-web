// The production image with its real headers: BASE_URL=http://127.0.0.1:8080.
import { test, expect } from '@playwright/test';
import { publicRoutes, themes, useTheme } from './helpers';

for (const theme of themes) {
  test(`nothing is blocked by the content policy: ${theme}`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('requestfailed', (request) => problems.push(request.url()));
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) =>
        console.error(`CSP ${event.violatedDirective} ${event.blockedURI}`),
      );
    });
    page.on('console', (message) => {
      // A missing page is expected below; its 404 is not a problem.
      if (message.type() === 'error' && !message.text().includes('404'))
        problems.push(message.text());
    });
    await useTheme(page, theme);
    for (const path of publicRoutes) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator('h1')).toBeVisible();
    }
    await page.goto('/');
    await expect(page.locator('apex-singularity[data-ready]')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.fonts.check('16px "Geist Sans"')),
    ).toBe(true);
    expect(problems).toEqual([]);
  });
}

test('a path without its slash redirects within the same origin', async ({
  page,
}) => {
  await page.goto('/products');
  await expect(page).toHaveURL('/products/');
});
