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
import { dictionaries } from '../../src/i18n';

const list = visibleProducts(products);
const names = list.map((product) => product.name);
const primary = (locale: 'en' | 'vi') =>
  list.map((product) => new URL(product.content[locale].primary.href).href);

const hrefs = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));

for (const [prefix, locale, language] of [
  ['', 'en', 'English'],
  ['/vi', 'vi', 'Vietnamese'],
] as const) {
  test(`homepage and products page show all four: ${language}`, async ({
    page,
  }) => {
    const errors = collectErrors(page);
    for (const [path, card, badges] of [
      [`${prefix}/`, '.showcase .panel', '.panel .access'],
      [`${prefix}/products/`, '.features .feature', '.jump .access'],
    ] as const) {
      await page.goto(path);
      await expect(page.locator(card)).toHaveCount(4);
      await expect(page.locator(`${card} :is(h2, h3)`)).toHaveText(names);
      for (const element of await page.locator(card).all())
        await expect(element).toBeVisible();
      expect(await hrefs(page, `${card} a.button`)).toEqual(primary(locale));
      await expect(page.locator(badges)).toHaveText(
        list.map((p) => dictionaries[locale].product.accessLabels[p.access]),
      );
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

test('every product page tells its story and links its neighbours', async ({
  page,
}) => {
  const errors = collectErrors(page);
  for (const product of list) {
    for (const [prefix, locale] of [
      ['', 'en'],
      ['/vi', 'vi'],
    ] as const) {
      const content = product.content[locale];
      await page.goto(`${prefix}/products/${product.slug}/`);
      await expect(page.locator('h1')).toHaveText(product.name);
      const url = new URL(content.primary.href).href;
      for (const area of ['.detail-hero', '.detail-final'])
        await expect(page.locator(`${area} a.button.accent`)).toHaveAttribute(
          'href',
          url,
        );
      await expect(page.locator('main a.button.accent')).toHaveCount(2);
      await expect(page.locator('.detail-hero a.button.secondary')).toHaveText(
        new RegExp(content.secondary.label),
      );
      await expect(page.locator('.crumbs [aria-current="page"]')).toHaveText(
        product.name,
      );
      await expect(page.locator('#features .detail-list li')).toHaveCount(
        content.features.length,
      );
      await expect(page.locator('.steps > li')).toHaveCount(
        product.workflow.length,
      );
      await expect(page.locator('.gallery .media')).toHaveCount(
        product.gallery.length,
      );
      await expect(page.locator('.start-list li')).toHaveText(content.start);
      expect(await hrefs(page, '.related li a')).toEqual(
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
    page.getByRole('link', { name: /download for windows/i }).first(),
  ).toHaveAttribute('href', 'https://photobooth.apexvoid.net/download/');
  expect(errors).toEqual([]);
});

test('breadcrumbs and the product overview show on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products/');
  await expect(page.locator('.jump a')).toHaveCount(4);
  for (const link of await page.locator('.jump a').all())
    await expect(link).toBeVisible();
  await page.goto('/products/fate/');
  await expect(
    page.locator('.crumbs').getByRole('link', { name: 'Products' }),
  ).toBeVisible();
});

test('the secondary action reaches the features of the same page', async ({
  page,
}) => {
  await page.goto('/products/ledger/');
  const link = page.getByRole('link', { name: /learn about ledger/i });
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/products/ledger/#features');
  await expect(page.locator('#features h2')).toBeInViewport();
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
    await expect(page.locator('.showcase .media img').first()).toBeVisible();
    await page
      .locator('header nav')
      .getByRole('link', { name: 'Products' })
      .click();
    await expect(page.locator('.features .feature')).toHaveCount(4);
    await context.close();
  }
});

const loaded = (image: Element) =>
  (image as HTMLImageElement).complete &&
  (image as HTMLImageElement).naturalWidth > 0;

test('screenshots load as they come near, in a format the page offers', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const requested: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/images/products/')) requested.push(path);
  });
  for (const product of list) {
    requested.length = 0;
    await page.goto(`/products/${product.slug}/`, { waitUntil: 'networkidle' });
    const cover = page.locator('.detail-hero .media img');
    await expect(cover).toHaveAttribute('loading', 'eager');
    await expect(cover).toHaveAttribute('fetchpriority', 'high');
    // The gallery at the foot of the page costs nothing until it is neared.
    for (const media of product.gallery)
      expect(requested.filter((path) => path.startsWith(media.base))).toEqual(
        [],
      );
    for (const image of await page.locator('main .media img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(loaded)).toBe(true);
    }
    expect(requested.every((path) => /\.(avif|webp)$/.test(path))).toBe(true);
  }
});

test('a screenshot that fails to load leaves the page usable', async ({
  page,
}) => {
  await page.route('**/images/products/**', (route) => route.abort());
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/products/photobooth/');
    const figure = page.locator('.detail-hero .media');
    await expect(figure.locator('img')).toHaveAttribute('alt', /\S{3,}/);
    await expect(figure.locator('figcaption')).toBeVisible();
    // The declared size keeps the page from collapsing around it.
    expect((await figure.locator('img').boundingBox())!.height).toBeGreaterThan(
      100,
    );
    await expect(
      page.getByRole('link', { name: /download for windows/i }).first(),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  }
});

test('the full-size link opens the largest file from the keyboard', async ({
  page,
}) => {
  await page.goto('/products/trading/');
  const link = page.locator('.detail-hero .media figcaption a');
  await expect(link).toHaveAccessibleName(/full size/i);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/images\/products\/trading\/.+-1440\.webp$/);
});

test('product pages hold still when reduced motion is asked for', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['/products/', '/products/fate/']) {
    await page.goto(route);
    for (const image of await page.locator('main .media img').all())
      await image.scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === 'running').length,
      ),
    ).toBe(0);
  }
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
    // Every supported width, then a phone held sideways.
    for (const [width, height] of [
      ...widths.map((value) => [value, 900]),
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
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
          const blocks =
            '.panel, .feature, .detail-hero, .detail-lead, .steps > li, .gallery, .detail-columns, .related li a, .jump li a';
          for (const block of document.querySelectorAll(blocks)) {
            // Siblings inside one block never cover each other.
            const parts = Array.from(
              block.querySelectorAll(
                ':scope > *, .feature-body > *, .detail-copy > *',
              ),
            ).filter(
              (part) =>
                part.getClientRects().length &&
                !part.matches('.feature-body, .detail-copy, .detail-lead'),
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
          for (const figure of document.querySelectorAll('.media')) {
            const frame = figure.getBoundingClientRect();
            for (const part of figure.querySelectorAll('img, figcaption')) {
              const box = part.getBoundingClientRect();
              if (
                box.left < frame.left - 0.5 ||
                box.right > frame.right + 0.5 ||
                box.bottom > frame.bottom + 0.5
              )
                issues.push('screenshot leaves its figure');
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
