import { test, expect, type Page } from '@playwright/test';
import { publicRoutes, themes, useTheme } from './helpers';

const stopColors = {
  dark: ['rgb(124, 58, 237)', 'rgb(168, 85, 247)', 'rgb(196, 181, 253)'],
  light: ['rgb(91, 33, 182)', 'rgb(124, 58, 237)', 'rgb(167, 139, 250)'],
};

async function inspectBrand(page: Page) {
  return page.evaluate(() => {
    const lockups = ['header', 'footer'].map((area) => {
      const all = document.querySelectorAll(`${area} .brand-lockup`);
      const lockup = all[0];
      const symbol = lockup.querySelector('.brand-symbol')!;
      const word = lockup.querySelector('.brand-wordmark')!;
      const s = symbol.getBoundingClientRect();
      const w = word.getBoundingClientRect();
      return {
        area,
        lockups: all.length,
        // Anything that could paint a second symbol.
        graphics: lockup.querySelectorAll('svg, img, picture, canvas').length,
        symbols: lockup.querySelectorAll('svg.brand-symbol').length,
        paths: symbol.querySelectorAll('path').length,
        wordmarks: lockup.querySelectorAll('.brand-wordmark').length,
        text: lockup.textContent!.trim(),
        pseudo: [lockup, symbol, word].flatMap((element) =>
          ['::before', '::after']
            .map((name) => getComputedStyle(element, name).content)
            .filter((content) => content !== 'none'),
        ),
        background: getComputedStyle(lockup).backgroundImage,
        size: { symbol: s.width, height: s.height },
        gap: w.left - s.right,
        centerOffset: Math.abs(s.top + s.height / 2 - (w.top + w.height / 2)),
        left: s.left,
        right: w.right,
        viewport: document.documentElement.clientWidth,
        stops: Array.from(
          symbol.querySelectorAll('stop'),
          (stop) => getComputedStyle(stop).stopColor,
        ),
        fillResolves:
          symbol.querySelector('path')!.getAttribute('fill') ===
          `url(#${symbol.querySelector('linearGradient')!.id})`,
      };
    });
    const ids = Array.from(
      document.querySelectorAll('[id]'),
      (node) => node.id,
    );
    return { lockups, duplicateIds: ids.length - new Set(ids).size };
  });
}

function assertBrand(
  result: Awaited<ReturnType<typeof inspectBrand>>,
  theme: 'dark' | 'light',
  label: string,
) {
  expect(result.duplicateIds, label).toBe(0);
  for (const lockup of result.lockups) {
    const where = `${label} ${lockup.area}: ${JSON.stringify(lockup)}`;
    expect(lockup, where).toMatchObject({
      lockups: 1,
      graphics: 1,
      symbols: 1,
      paths: 1,
      wordmarks: 1,
      text: 'ApexVoid',
      pseudo: [],
      background: 'none',
      fillResolves: true,
      stops: stopColors[theme],
    });
    expect(lockup.size.symbol, where).toBeGreaterThanOrEqual(34);
    expect(lockup.size.symbol, where).toBeLessThanOrEqual(46);
    expect(lockup.size.height, where).toBeGreaterThan(18);
    expect(lockup.gap, where).toBeGreaterThanOrEqual(8);
    expect(lockup.gap, where).toBeLessThanOrEqual(12);
    expect(lockup.centerOffset, where).toBeLessThanOrEqual(1.5);
    // Inside the page padding, not merely inside the window.
    expect(lockup.left, where).toBeGreaterThanOrEqual(18);
    expect(lockup.right, where).toBeLessThanOrEqual(lockup.viewport - 18);
  }
}

for (const theme of themes) {
  for (const width of [390, 1440]) {
    test(`one logo per lockup on every page: ${theme} ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await useTheme(page, theme);
      for (const path of publicRoutes) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        assertBrand(await inspectBrand(page), theme, `${theme} ${path}`);
      }
    });
  }
}

test('repeated theme switching keeps one stable symbol', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const before = (await inspectBrand(page)).lockups.map((item) => item.size);
  for (let round = 0; round < 3; round++) {
    for (const theme of ['light', 'dark'] as const) {
      await page.locator(`[data-theme-choice="${theme}"]`).click();
      const result = await inspectBrand(page);
      assertBrand(result, theme, `round ${round} ${theme}`);
      expect(result.lockups.map((item) => item.size)).toEqual(before);
    }
    await page.locator('[data-theme-choice="system"]').click();
    assertBrand(await inspectBrand(page), 'dark', `round ${round} system`);
  }
});
