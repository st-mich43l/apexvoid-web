import { expect, type Page } from '@playwright/test';
import type { RendererStats } from '../../src/lib/graphics/singularity/types';

export const publicRoutes = [
  '/',
  '/products/',
  '/products/photobooth/',
  '/about/',
  '/contact/',
  '/404.html',
  '/vi/',
  '/vi/products/',
  '/vi/products/photobooth/',
  '/vi/about/',
  '/vi/contact/',
  '/vi/404/',
];

export const themes = ['dark', 'light'] as const;

export const widths = [
  320, 360, 375, 390, 430, 761, 768, 1024, 1280, 1440, 1920,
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

export async function ready(page: Page) {
  await expect(page.locator('apex-singularity[data-ready]')).toBeVisible();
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
