import { expect, type Page } from '@playwright/test';
import { products, visibleProducts } from '../../src/data/products';
import type { RendererStats } from '../../src/lib/graphics/singularity/types';

export const slugs = visibleProducts(products).map((product) => product.slug);

const englishRoutes = [
  '/',
  '/products/',
  '/architecture/',
  ...slugs.map((slug) => `/products/${slug}/`),
  '/portfolio/',
  '/about/',
  '/contact/',
];

export const contentRoutes = [
  ...englishRoutes,
  ...englishRoutes.map((route) => `/vi${route}`),
];

export const publicRoutes = [...contentRoutes, '/404.html', '/vi/404/'];

export const themes = ['dark', 'light'] as const;

export const widths = [
  320, 360, 375, 390, 430, 761, 768, 1024, 1280, 1440, 1920, 2560,
] as const;

export const useTheme = (page: Page, theme: string) =>
  page.addInitScript(
    (value) => localStorage.setItem('apexvoid-theme', value),
    theme,
  );

export const stats = (page: Page) =>
  page
    .locator('apex-singularity')
    .evaluate((element) =>
      (element as unknown as { stats(): RendererStats }).stats(),
    );

/**
 * Waits for the first frame. A precondition, not a speed assertion: parallel
 * software-rendered pages can take several seconds to draw it.
 */
export async function ready(page: Page) {
  await expect(page.locator('apex-singularity[data-ready]')).toBeVisible({
    timeout: 20_000,
  });
}

/** Freezes the galaxy at a fixed time and tier for reproducible output. */
export async function seek(page: Page, time: number, tier = 'high') {
  await ready(page);
  await page.locator('apex-singularity').evaluate(
    (element, detail) => {
      element.dispatchEvent(new CustomEvent('singularity:seek', { detail }));
    },
    { time, tier },
  );
}

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}
