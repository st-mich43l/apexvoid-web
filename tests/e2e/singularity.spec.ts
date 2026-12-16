import { test, expect, type Page } from '@playwright/test';
import {
  collectErrors,
  publicRoutes,
  ready,
  seek,
  stats,
  themes,
  useTheme,
} from './helpers';

/** Alpha at the canvas border, and color at the event horizon. */
const pixels = (page: Page) =>
  page.locator('apex-singularity canvas').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext('2d')!;
    const { width, height } = canvas;
    const data = context.getImageData(0, 0, width, height).data;
    let edge = 0;
    let lit = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 40) lit++;
        if (x < 2 || y < 2 || x >= width - 2 || y >= height - 2)
          edge = Math.max(edge, alpha);
      }
    // A point above the near side of the disk, inside the event horizon.
    const unit = Math.min(width / 8.6, height / 5.6);
    const x = Math.round(width / 2);
    const y = Math.round(height / 2 + unit * 0.15 - unit * 0.45);
    const index = (y * width + x) * 4;
    return {
      edge,
      coverage: lit / (width * height),
      horizon: Array.from(data.slice(index, index + 4)),
    };
  });

const frameCountAfter = async (page: Page, ms: number) => {
  const before = (await stats(page)).frames;
  await page.waitForTimeout(ms);
  return (await stats(page)).frames - before;
};

test('only the home pages run one procedural galaxy', async ({ page }) => {
  const errors = collectErrors(page);
  const images: string[] = [];
  page.on('request', (request) => {
    if (['image', 'media'].includes(request.resourceType()))
      images.push(new URL(request.url()).pathname);
  });
  for (const path of publicRoutes) {
    await page.goto(path);
    const home = path === '/' || path === '/vi/';
    await expect(page.locator('apex-singularity')).toHaveCount(home ? 1 : 0);
    if (!home) continue;
    await ready(page);
    await expect(page.locator('.hero canvas')).toHaveCount(2);
    await expect(page.locator('.hero :is(img, picture, video)')).toHaveCount(0);
    const backgrounds = await page
      .locator('.hero, .hero *')
      .evaluateAll((elements) =>
        elements
          .flatMap((element) =>
            ['', '::before', '::after'].map(
              (name) => getComputedStyle(element, name).backgroundImage,
            ),
          )
          .filter((value) => value.includes('url(')),
      );
    expect(backgrounds).toEqual([]);
  }
  expect(
    images.filter(
      (path) => !/favicon|\/images\/products\/|\/_astro\/portrait\./.test(path),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});

for (const theme of themes) {
  for (const width of [320, 390, 1024, 1440]) {
    test(`canvas stays contained with no box edge: ${theme} ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await useTheme(page, theme);
      await page.goto('/');
      await seek(page, 12);
      const boxes = await page.evaluate(() => ({
        art: document.querySelector('.hero-art')!.getBoundingClientRect(),
        canvas: document
          .querySelector('apex-singularity canvas')!
          .getBoundingClientRect(),
        viewport: document.documentElement.clientWidth,
      }));
      expect(boxes.canvas.width).toBeGreaterThan(200);
      expect(boxes.canvas.left).toBeGreaterThanOrEqual(boxes.art.left - 0.5);
      expect(boxes.canvas.right).toBeLessThanOrEqual(boxes.art.right + 0.5);
      expect(boxes.canvas.top).toBeGreaterThanOrEqual(boxes.art.top - 0.5);
      expect(boxes.canvas.bottom).toBeLessThanOrEqual(boxes.art.bottom + 0.5);
      expect(boxes.canvas.right).toBeLessThanOrEqual(boxes.viewport);
      expect(boxes.canvas.width / boxes.canvas.height).toBeCloseTo(4 / 3, 1);
      const result = await pixels(page);
      expect(result.edge, 'canvas border stays transparent').toBeLessThan(6);
      expect(result.coverage).toBeGreaterThan(0.08);
      const [red, green, blue, alpha] = result.horizon;
      expect(alpha).toBe(255);
      expect(Math.max(red, green, blue)).toBeLessThan(40);
    });
  }
}

test('a seeked frame is reproducible and time changes it', async ({ page }) => {
  const frame = async (time: number) => {
    await page.goto('/');
    await seek(page, time);
    return page
      .locator('apex-singularity canvas')
      .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  };
  const first = await frame(12);
  expect(await frame(12)).toBe(first);
  expect(await frame(30)).not.toBe(first);
});

test('theme switching repaints with the other palette', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await seek(page, 12);
  const read = () =>
    page
      .locator('apex-singularity canvas')
      .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const dark = await read();
  const canvas = await page.locator('apex-singularity canvas').elementHandle();
  await page.locator('[data-theme-choice="light"]').click();
  await expect(page.locator('apex-singularity')).toHaveAttribute(
    'data-palette',
    'light',
  );
  expect(await read()).not.toBe(dark);
  await page.locator('[data-theme-choice="dark"]').click();
  await expect(page.locator('apex-singularity')).toHaveAttribute(
    'data-palette',
    'dark',
  );
  expect(await read()).toBe(dark);
  // The same canvas element survives the switch.
  expect(await canvas!.evaluate((node) => node.isConnected)).toBe(true);
});

test('animation stops offscreen and when the page is hidden', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await ready(page);
  const host = page.locator('apex-singularity');
  await expect(host).toHaveAttribute('data-state', 'running');
  // That it runs, not how fast: a shared software renderer manages a few fps.
  const { frames } = await stats(page);
  await expect
    .poll(async () => (await stats(page)).frames - frames)
    .toBeGreaterThan(2);

  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(host).toHaveAttribute('data-state', 'paused');
  expect(await frameCountAfter(page, 500)).toBe(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(host).toHaveAttribute('data-state', 'running');

  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => value,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  await expect(host).toHaveAttribute('data-state', 'paused');
  expect(await frameCountAfter(page, 500)).toBe(0);
  await setHidden(false);
  await expect(host).toHaveAttribute('data-state', 'running');

  const removed = await host.evaluate(async (element) => {
    const instance = element as unknown as { frames: number };
    element.remove();
    const before = instance.frames;
    await new Promise((resolve) => setTimeout(resolve, 300));
    return instance.frames - before;
  });
  expect(removed).toBe(0);
});

test('reduced motion renders one composed frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  const host = page.locator('apex-singularity');
  await expect(host).toHaveAttribute('data-state', 'static');
  await expect(host.locator('button')).toBeHidden();
  expect(await frameCountAfter(page, 600)).toBe(0);
  expect((await pixels(page)).coverage).toBeGreaterThan(0.08);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(host).toHaveAttribute('data-state', 'running');
});

for (const [path, pause, play] of [
  ['/', 'Pause galaxy animation', 'Play galaxy animation'],
  ['/vi/', 'Tạm dừng chuyển động thiên hà', 'Phát chuyển động thiên hà'],
]) {
  test(`visitors can pause motion, and it persists: ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    const host = page.locator('apex-singularity');
    await page.getByRole('button', { name: pause }).press('Enter');
    await expect(host).toHaveAttribute('data-state', 'static');
    expect(await frameCountAfter(page, 400)).toBe(0);
    await page.reload();
    await expect(host).toHaveAttribute('data-state', 'static');
    await page.getByRole('button', { name: play }).click();
    await expect(host).toHaveAttribute('data-state', 'running');
  });
}

test('resizing keeps the backing store matched to the container', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await seek(page, 12);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1920, 1080],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.locator('apex-singularity canvas').evaluate((element) => {
          const canvas = element as HTMLCanvasElement;
          const ratio = canvas.width / canvas.clientWidth;
          return (
            Math.abs(canvas.height - canvas.clientHeight * ratio) <= 2 &&
            ratio <= 1.51 &&
            ratio >= 0.99
          );
        }),
      )
      .toBe(true);
    await expect
      .poll(async () => {
        const client = await page
          .locator('apex-singularity canvas')
          .evaluate((canvas) => canvas.clientWidth);
        return Math.abs((await stats(page)).width - client);
      })
      .toBeLessThanOrEqual(1);
    expect((await pixels(page)).edge).toBeLessThan(6);
  }
  expect(errors).toEqual([]);
});

test('a CSS composition stands in without canvas support', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.locator('apex-singularity .fallback')).toBeVisible();
  await expect(page.locator('apex-singularity .horizon')).toBeVisible();
  await expect(page.locator('apex-singularity[data-ready]')).toHaveCount(0);
  await expect(page.locator('apex-singularity button')).toBeHidden();
  await expect(page.locator('h1')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const width of [390, 1440]) {
  test(`the site stays usable without JavaScript: ${width}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 844 },
    });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('apex-singularity .fallback')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.menu-toggle')).toBeHidden();
    await expect(page.locator('.theme-switch')).toBeHidden();
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'About' })
      .click();
    await expect(page).toHaveURL(/\/about\/$/);
    await context.close();
  });
}

test('the star field fills the hero behind the content', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await seek(page, 12);
  const result = await page.evaluate(() => {
    const hero = document.querySelector('.hero')!.getBoundingClientRect();
    const sky = document.querySelector<HTMLCanvasElement>('canvas[data-sky]')!;
    const box = sky.getBoundingClientRect();
    const data = sky
      .getContext('2d')!
      .getImageData(0, 0, sky.width, sky.height).data;
    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 20) lit++;
    const heading = document.querySelector('h1')!.getBoundingClientRect();
    return {
      covers:
        Math.abs(box.width - hero.width) < 1 &&
        Math.abs(box.height - hero.height) < 1,
      lit,
      onTop: document.elementFromPoint(heading.left + 5, heading.top + 20)!
        .tagName,
    };
  });
  expect(result.covers).toBe(true);
  expect(result.lit).toBeGreaterThan(500);
  expect(result.onTop).toBe('H1');
  expect((await stats(page)).stars).toBeGreaterThan(60);
});

test('the mouse links stars without moving the background', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await ready(page);
  await page.mouse.move(1300, 200);
  await page.mouse.move(1320, 220);
  await expect
    .poll(async () => (await stats(page)).pointer)
    .toBeGreaterThan(0.9);
  // Same instant, with and without the cursor: every star stays put.
  const result = await page.locator('apex-singularity').evaluate((element) => {
    const host = element as unknown as {
      pointer: { x: number; y: number; strength: number };
      sky: {
        x: Float32Array;
        y: Float32Array;
        draw(time: number, pointer: object): void;
      };
    };
    const positions = (pointer: object) => {
      host.sky.draw(50, pointer);
      return [...host.sky.x, ...host.sky.y];
    };
    const active = positions(host.pointer);
    const resting = positions({ x: -1e4, y: -1e4, strength: 0 });
    return {
      same: active.every((value, i) => value === resting[i]),
      shift: element.querySelector<HTMLElement>('.stage')!.style.translate,
    };
  });
  expect(result).toEqual({ same: true, shift: '' });
  // Leaving the hero fades the links out.
  await page.mouse.move(700, 20);
  await expect.poll(async () => (await stats(page)).pointer).toBeLessThan(0.1);
});

test('the mouse moves nothing under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  await page.mouse.move(900, 300);
  await page.mouse.move(920, 320);
  expect(await frameCountAfter(page, 400)).toBe(0);
  expect((await stats(page)).pointer).toBe(0);
});

test('resizing the window does not scatter the stars', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await seek(page, 200);
  const read = () =>
    page.locator('apex-singularity').evaluate((element) => {
      const { sky } = element as unknown as {
        sky: { x: Float32Array; y: Float32Array };
      };
      return Array.from(sky.x, (x, i) => [x, sky.y[i]]);
    });
  const before = await read();
  await page.setViewportSize({ width: 1420, height: 900 });
  await expect.poll(async () => (await stats(page)).width).toBeLessThan(750);
  const after = await read();
  const moved = before
    .slice(0, after.length)
    .map(([x, y], i) => Math.hypot(after[i][0] - x, after[i][1] - y));
  // The sky shrank by 20px, so no star needs to move further than that.
  expect(Math.max(...moved)).toBeLessThan(40);
});

for (const width of [390, 1440, 1920]) {
  test(`the pause button sits at the right edge: ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await ready(page);
    const gap = await page
      .locator('apex-singularity button')
      .evaluate(
        (button) =>
          document.documentElement.clientWidth -
          button.getBoundingClientRect().right,
      );
    expect(gap).toBeGreaterThanOrEqual(12);
    expect(gap).toBeLessThanOrEqual(20);
  });
}
