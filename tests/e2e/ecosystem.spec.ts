import { test, expect, type Page } from '@playwright/test';
import { products, visibleProducts } from '../../src/data/products';
import {
  collectErrors,
  publicRoutes,
  slugs,
  themes,
  useTheme,
  widths,
} from './helpers';

const list = visibleProducts(products);
const names = list.map((product) => product.name);
const websites = list.map((product) => `${product.website}/`);

const hrefs = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));

for (const [prefix, language] of [
  ['', 'English'],
  ['/vi', 'Vietnamese'],
] as const) {
  test(`homepage and products page show all four: ${language}`, async ({
    page,
  }) => {
    const errors = collectErrors(page);
    for (const [path, card] of [
      [`${prefix}/`, '.showcase .panel'],
      [`${prefix}/products/`, '.features .feature'],
    ] as const) {
      await page.goto(path);
      await expect(page.locator(card)).toHaveCount(4);
      await expect(page.locator(`${card} :is(h2, h3)`)).toHaveText(names);
      for (const element of await page.locator(card).all())
        await expect(element).toBeVisible();
      expect(await hrefs(page, `${card} a.button`)).toEqual(websites);
      expect(await hrefs(page, `${card} a.product-more`)).toEqual(
        slugs.map((slug) => `${prefix}/products/${slug}/`),
      );
      await expect(page.locator('footer ul a[href*="/products/"]')).toHaveCount(
        5,
      );
    }
    expect(errors).toEqual([]);
  });
}

test('every product page links its own site and its neighbours', async ({
  page,
}) => {
  const errors = collectErrors(page);
  for (const product of list) {
    for (const prefix of ['', '/vi']) {
      await page.goto(`${prefix}/products/${product.slug}/`);
      await expect(page.locator('h1')).toHaveText(product.name);
      await expect(
        page.locator('.detail-hero a.button.accent'),
      ).toHaveAttribute('href', `${product.website}/`);
      expect(await hrefs(page, '.related a')).toEqual(
        slugs
          .filter((slug) => slug !== product.slug)
          .map((slug) => `${prefix}/products/${slug}/`),
      );
    }
    // Switching language keeps the product.
    await page
      .locator('.locale-switch')
      .getByRole('link', { name: 'EN' })
      .click();
    await expect(page).toHaveURL(`/products/${product.slug}/`);
    await expect(page.locator('h1')).toHaveText(product.name);
  }
  await page.goto('/products/photobooth/');
  await expect(
    page.getByRole('link', { name: /download for windows/i }),
  ).toHaveAttribute('href', 'https://photobooth.apexvoid.net/download/');
  expect(errors).toEqual([]);
});

test('Products menu works with a pointer and a keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/products/ledger/');
  const toggle = page.getByRole('button', { name: 'Show products' });
  const menu = page.locator('#products-menu');
  await expect(menu).toBeHidden();
  await expect(
    page.locator('header .has-menu > a[aria-current="true"]'),
  ).toHaveCount(1);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu.getByRole('link')).toHaveCount(5);
  await expect(menu.locator('a[aria-current="page"]')).toContainText(
    'ApexVoid Ledger',
  );
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link').first()).toBeFocused();
  // Tabbing past the last entry closes the menu.
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('Tab');
  await expect(menu).toBeHidden();

  await toggle.click();
  await page.mouse.click(40, 600);
  await expect(menu).toBeHidden();
});

test('mobile menu lists the four products', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/vi/');
  await page.locator('.menu-toggle').click();
  const links = page.locator('#products-menu li:not(.submenu-all) a');
  await expect(links).toHaveCount(4);
  for (const link of await links.all()) {
    await expect(link).toBeVisible();
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  const bottom = await page
    .locator('#navigation')
    .evaluate((nav) => nav.getBoundingClientRect().bottom);
  expect(bottom).toBeLessThanOrEqual(568);
  await links.first().click();
  await expect(page).toHaveURL('/vi/products/fate/');
});

test('products stay reachable without JavaScript', async ({ browser }) => {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 844 },
    });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('.submenu-toggle')).toBeHidden();
    await expect(page.locator('.showcase .art .step').first()).toBeVisible();
    await page
      .locator('header nav')
      .getByRole('link', { name: 'Products' })
      .click();
    await expect(page.locator('.features .feature')).toHaveCount(4);
    await context.close();
  }
});

test('artwork assembles once when scrolled to, and never loops', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const art = page.locator('.showcase .art').nth(2);
  await expect(art).toHaveClass(/wait/);
  await art.scrollIntoViewIfNeeded();
  await expect(art).toHaveClass(/play/);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === 'running').length,
      ),
    )
    .toBe(0);
});

test('reduced motion shows the artwork at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.art.wait, .art.play')).toHaveCount(0);
});

for (const theme of themes) {
  test(`product layouts hold at every width: ${theme}`, async ({ page }) => {
    test.setTimeout(240000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await useTheme(page, theme);
    const routes = publicRoutes.filter(
      (route) =>
        route.includes('/products/') || route === '/vi/' || route === '/',
    );
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready);
        const problems = await page.evaluate(() => {
          const issues: string[] = [];
          const viewport = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > viewport)
            issues.push('horizontal scroll');
          const overlaps = (a: DOMRect, b: DOMRect) =>
            a.left < b.right - 0.5 &&
            b.left < a.right - 0.5 &&
            a.top < b.bottom - 0.5 &&
            b.top < a.bottom - 0.5;
          const blocks = '.panel, .feature, .detail-hero, .gallery, .related a';
          for (const block of document.querySelectorAll(blocks)) {
            // Siblings inside one block never cover each other.
            const parts = Array.from(
              block.querySelectorAll(
                ':scope > *, .feature-body > *, .detail-copy > *',
              ),
            ).filter(
              (part) =>
                part.getClientRects().length &&
                !part.matches('.feature-body, .detail-copy'),
            );
            parts.forEach((first, i) =>
              parts.slice(i + 1).forEach((second) => {
                if (
                  overlaps(
                    first.getBoundingClientRect(),
                    second.getBoundingClientRect(),
                  )
                )
                  issues.push(
                    `${block.className}: ${first.className || first.tagName} overlaps ${second.className || second.tagName}`,
                  );
              }),
            );
          }
          const measured =
            'main h1, main h2, main h3, main p, main li, main .button, main figcaption, main dd';
          for (const element of document.querySelectorAll<HTMLElement>(
            measured,
          )) {
            if (!element.getClientRects().length) continue;
            const box = element.getBoundingClientRect();
            if (box.width < 2) continue;
            const name = `${element.tagName} "${element.textContent!.trim().slice(0, 30)}"`;
            if (box.left < -0.5 || box.right > viewport + 0.5)
              issues.push(`${name} leaves the viewport`);
            if (element.scrollWidth > element.clientWidth + 1)
              issues.push(`${name} is clipped`);
          }
          for (const art of document.querySelectorAll('.art')) {
            const frame = art.getBoundingClientRect();
            for (const part of art.querySelectorAll('svg, img, figcaption')) {
              const box = part.getBoundingClientRect();
              if (
                box.left < frame.left - 0.5 ||
                box.right > frame.right + 0.5 ||
                box.bottom > frame.bottom + 0.5
              )
                issues.push('artwork leaves its frame');
            }
          }
          // Panels sharing a row are the same height with aligned headings.
          const rows = new Map<number, Element[]>();
          for (const panel of document.querySelectorAll('.panel')) {
            const top = Math.round(panel.getBoundingClientRect().top);
            rows.set(top, [...(rows.get(top) ?? []), panel]);
          }
          for (const row of rows.values()) {
            for (const part of [
              ':scope',
              'h3',
              '.panel-text',
              '.product-actions',
            ]) {
              const tops = row.map(
                (panel) =>
                  (part === ':scope'
                    ? panel
                    : panel.querySelector(part)!
                  ).getBoundingClientRect()[
                    part === ':scope' ? 'height' : 'top'
                  ],
              );
              if (Math.max(...tops) - Math.min(...tops) > 1)
                issues.push(`panels in a row differ at ${part}`);
            }
          }
          const columns = rows.size;
          if (document.querySelector('.showcase'))
            if (columns !== (innerWidth > 760 ? 2 : 4))
              issues.push(`showcase has ${columns} rows`);
          return issues;
        });
        expect(problems, `${theme} ${width} ${route}`).toEqual([]);
        await expect(
          page.locator('header .brand-lockup svg, header .identity svg'),
        ).toHaveCount(1);
        await expect(page.locator('footer .identity svg')).toHaveCount(1);
      }
    }
  });
}
