/** Review captures. Run with `pnpm test:visual` after a production build. */
import { test } from '@playwright/test';
import { mkdirSync, rmSync } from 'node:fs';
import { ready, seek, themes, useTheme } from './helpers';

const output = 'docs/visual-qa/after/1.5.2';
const screens = [
  {
    name: 'desktop',
    viewport: { width: 1440, height: 900 },
    scale: 1,
    tier: 'high',
  },
  {
    name: 'mobile',
    viewport: { width: 390, height: 844 },
    scale: 2,
    tier: 'balanced',
  },
];

test.skip(!process.env.CAPTURE_VISUALS, 'capture only on request');
test.beforeAll(() => mkdirSync(output, { recursive: true }));

for (const theme of themes) {
  for (const screen of screens) {
    test(`capture pages: ${screen.name} ${theme}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: screen.viewport,
        deviceScaleFactor: screen.scale,
        colorScheme: theme,
      });
      const page = await context.newPage();
      await useTheme(page, theme);
      for (const [prefix, path] of [
        ['home', '/'],
        ['home-vi', '/vi/'],
      ]) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await seek(page, 12, screen.tier);
        await page.screenshot({
          path: `${output}/${prefix}-${screen.name}-${theme}.png`,
        });
        if (screen.name === 'mobile')
          await page.locator('.hero').screenshot({
            path: `${output}/${prefix}-hero-${screen.name}-${theme}.png`,
            // Keep the sticky header from covering the element capture.
            style: '.header { position: static }',
          });
      }
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      for (const [name, selector] of [
        ['header', '.header'],
        ['footer', 'footer'],
      ])
        await page.locator(selector).screenshot({
          path: `${output}/${name}-${screen.name}-${theme}.png`,
        });
      await context.close();
    });
  }

  test(`capture galaxy timestamps: ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await useTheme(page, theme);
    await page.goto('/');
    for (const time of [0, 12, 40]) {
      await seek(page, time);
      await page
        .locator('.hero-art')
        .screenshot({ path: `${output}/galaxy-${theme}-t${time}.png` });
    }
  });
}

test('record the motion preview', async ({ browser }) => {
  const size = { width: 1280, height: 800 };
  const context = await browser.newContext({
    viewport: size,
    colorScheme: 'dark',
    recordVideo: { dir: `${output}/video-tmp`, size },
  });
  const page = await context.newPage();
  await page.goto('/');
  await ready(page);
  await page.waitForTimeout(1500);
  // Sweep the cursor through the stars and around the black hole, then leave.
  for (const [x, y] of [
    [180, 160],
    [620, 640],
    [1120, 600],
    [1100, 200],
    [700, 140],
  ])
    await page.mouse.move(x, y, { steps: 45 });
  await page.mouse.move(640, 20, { steps: 10 });
  await page.waitForTimeout(1200);
  const video = page.video()!;
  await context.close();
  await video.saveAs(`${output}/galaxy-motion.webm`);
  rmSync(`${output}/video-tmp`, { recursive: true, force: true });
});
