import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import {
  collectErrors,
  publicRoutes,
  ready,
  stats,
  themes,
  useTheme,
} from './helpers';

const host = (page: Page) => page.locator('apex-singularity');
const fallback = (page: Page) => page.locator('apex-singularity .fallback');

/** Loses or restores the renderer's context, as a graphics driver reset does. */
const context = (page: Page, action: 'lose' | 'restore') =>
  host(page).evaluate((element, name) => {
    const target = element as unknown as {
      renderer: { gl: WebGL2RenderingContext };
      extension?: WEBGL_lose_context;
    };
    target.extension ??= target.renderer.gl.getExtension('WEBGL_lose_context')!;
    if (name === 'lose') target.extension.loseContext();
    else target.extension.restoreContext();
  }, action);

const framesIn = async (page: Page, ms: number) => {
  const before = (await stats(page)).frames;
  await page.waitForTimeout(ms);
  return (await stats(page)).frames - before;
};

const opaquePixels = (page: Page) =>
  page.locator('apex-singularity canvas').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const data = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height).data;
    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 40) lit++;
    return lit / (data.length / 4);
  });

test('a lost context shows the fallback until it returns', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await ready(page);
  await context(page, 'lose');
  await expect(fallback(page)).toBeVisible();
  await expect(host(page)).not.toHaveAttribute('data-ready');
  await expect(host(page)).toHaveAttribute('data-state', 'paused');
  expect(await framesIn(page, 400)).toBe(0);

  await context(page, 'restore');
  await ready(page);
  await expect(fallback(page)).toBeHidden();
  await expect(host(page)).toHaveAttribute('data-state', 'running');
  expect(await opaquePixels(page)).toBeGreaterThan(0.08);
  expect(errors).toEqual([]);
});

test('a context restored while paused is redrawn and stays paused', async ({
  page,
}) => {
  await page.goto('/');
  await ready(page);
  await page.getByRole('button', { name: 'Pause galaxy animation' }).click();
  await context(page, 'lose');
  await expect(fallback(page)).toBeVisible();
  await context(page, 'restore');
  await ready(page);
  await expect(host(page)).toHaveAttribute('data-state', 'static');
  expect(await opaquePixels(page)).toBeGreaterThan(0.08);
  expect(await framesIn(page, 400)).toBe(0);
});

for (const [name, sabotage] of [
  [
    'WebGL 2 is unavailable',
    () => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        options?: unknown,
      ) {
        if (type !== 'webgl2')
          return original.call(this, type as '2d', options as undefined);
        const counter = window as unknown as { attempts: number };
        counter.attempts = (counter.attempts ?? 0) + 1;
        return null;
      } as typeof original;
    },
  ],
  [
    'a shader does not link',
    () => {
      const original = WebGL2RenderingContext.prototype.getProgramParameter;
      WebGL2RenderingContext.prototype.getProgramParameter = function (
        program,
        parameter,
      ) {
        if (parameter !== this.LINK_STATUS)
          return original.call(this, program, parameter);
        const counter = window as unknown as { attempts: number };
        counter.attempts = (counter.attempts ?? 0) + 1;
        return false;
      };
    },
  ],
] as const) {
  test(`the page works, without retrying, when ${name}`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(sabotage);
    await page.goto('/');
    const attempts = () =>
      page.evaluate(
        () => (window as unknown as { attempts?: number }).attempts ?? 0,
      );
    await expect.poll(attempts).toBe(1);
    await page.waitForTimeout(500);
    expect(await attempts()).toBe(1);
    await expect(fallback(page)).toBeVisible();
    await expect(page.locator('apex-singularity button')).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
    await page
      .locator('header nav')
      .getByRole('link', { name: 'About' })
      .click();
    await expect(page).toHaveURL('/about/');
    expect(errors).toEqual([]);
  });
}

test('a manual pause survives theme, visibility and size changes', async ({
  page,
}) => {
  await page.goto('/');
  await ready(page);
  await page.getByRole('button', { name: 'Pause galaxy animation' }).click();
  await expect(host(page)).toHaveAttribute('data-state', 'static');

  await page.locator('[data-theme-choice="light"]').click();
  await expect(host(page)).toHaveAttribute('data-palette', 'light');
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );
  const { width } = await stats(page);
  await page.setViewportSize({ width: 900, height: 700 });
  // The redraw at the new size is expected; wait for it before counting.
  await expect.poll(async () => (await stats(page)).width).not.toBe(width);
  await expect(host(page)).toHaveAttribute('data-state', 'static');
  expect(await framesIn(page, 500)).toBe(0);
});

test('reconnecting leaves one animation loop and frees the old context', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame;
    const counter = window as unknown as { requests: number };
    counter.requests = 0;
    window.requestAnimationFrame = (callback) => {
      counter.requests += 1;
      return original(callback);
    };
  });
  await page.goto('/');
  await ready(page);
  // Requests per animation frame the browser actually delivers.
  const loops = () =>
    page.evaluate(async () => {
      const counter = window as unknown as { requests: number };
      const before = counter.requests;
      let frames = 0;
      await new Promise<void>((resolve) => {
        const next = () =>
          ++frames < 30 ? requestAnimationFrame(next) : resolve();
        requestAnimationFrame(next);
      });
      // Less the 30 requests made here.
      return (counter.requests - before - 30) / 30;
    });
  expect(await loops()).toBeLessThan(1.3);

  const freed = await host(page).evaluate(async (element) => {
    const { gl } = (
      element as unknown as { renderer: { gl: WebGL2RenderingContext } }
    ).renderer;
    const parent = element.parentElement!;
    for (let round = 0; round < 3; round++) {
      element.remove();
      parent.append(element);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    return gl.isContextLost();
  });
  expect(freed).toBe(true);
  await ready(page);
  await expect(host(page)).toHaveAttribute('data-state', 'running');
  expect(await loops()).toBeLessThan(1.3);
});

for (const scheme of themes) {
  test(`a fresh visit is ${scheme} before the first paint`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (!document.body) return;
        (window as unknown as { themeAtBody?: string }).themeAtBody =
          document.documentElement.dataset.theme;
        observer.disconnect();
      }).observe(document, { subtree: true, childList: true });
    });
    await page.goto('/');
    expect(
      await page.evaluate(
        () => (window as unknown as { themeAtBody?: string }).themeAtBody,
      ),
    ).toBe(scheme);
  });
}

test('an explicit theme ignores a change of system theme', async ({ page }) => {
  await useTheme(page, 'light');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('the mobile menu closes when focus moves past it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: /menu/i });
  await menu.click();
  await page.getByRole('button', { name: /follow system theme/i }).focus();
  await page.keyboard.press('Tab');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  // Nothing is left covering what now has focus.
  await expect(page.locator('#navigation')).toBeHidden();

  await menu.click();
  await page.mouse.click(40, 700);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('the skip link moves the keyboard to the content', async ({ page }) => {
  await page.goto('/about/');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('header targets are at least 24px', async ({ page }) => {
  for (const width of [761, 844, 1440]) {
    await page.setViewportSize({ width, height: 600 });
    for (const path of ['/', '/vi/']) {
      await page.goto(path);
      const small = await page
        .locator('header a[href], header button')
        .evaluateAll((elements) =>
          elements
            .filter((element) => !element.closest('.submenu'))
            .map((element) => ({
              name: element.textContent!.trim(),
              box: element.getBoundingClientRect(),
            }))
            .filter(
              ({ box }) => box.width && (box.width < 24 || box.height < 24),
            )
            .map(({ name }) => name),
        );
      expect(small, `${width} ${path}`).toEqual([]);
    }
  }
});

for (const theme of themes) {
  test(`every page passes WCAG 2.2 AA checks: ${theme}`, async ({ page }) => {
    test.setTimeout(240_000);
    await useTheme(page, theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of publicRoutes) {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page })
          .withTags([
            'wcag2a',
            'wcag2aa',
            'wcag21a',
            'wcag21aa',
            'wcag22aa',
            'best-practice',
          ])
          .analyze();
        expect(violations, `${width} ${path}`).toEqual([]);
      }
    }
  });
}

test('no page scrolls sideways on a short landscape phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 667, height: 375 });
  for (const path of publicRoutes) {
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
});
