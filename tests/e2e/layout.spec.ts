import { test, expect } from '@playwright/test';
import { themes, useTheme, widths } from './helpers';

for (const theme of themes) {
  for (const path of ['/', '/vi/']) {
    test(`header, hero and footer geometry: ${theme} ${path}`, async ({
      page,
    }) => {
      test.setTimeout(90000);
      await useTheme(page, theme);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const problems = await page.evaluate(() => {
          const issues: string[] = [];
          const viewport = document.documentElement.clientWidth;
          const rect = (selector: string) =>
            document.querySelector(selector)!.getBoundingClientRect();
          const shown = (selector: string) =>
            Array.from(document.querySelectorAll<HTMLElement>(selector))
              .filter((element) => element.getClientRects().length)
              .map((element) => ({
                name: `${selector} "${element.textContent!.trim().slice(0, 24)}"`,
                element,
                box: element.getBoundingClientRect(),
              }));
          const overlaps = (a: DOMRect, b: DOMRect) =>
            a.left < b.right - 0.5 &&
            b.left < a.right - 0.5 &&
            a.top < b.bottom - 0.5 &&
            b.top < a.bottom - 0.5;
          const disjoint = (items: ReturnType<typeof shown>) =>
            items.forEach((first, i) =>
              items.slice(i + 1).forEach((second) => {
                if (overlaps(first.box, second.box))
                  issues.push(`${first.name} overlaps ${second.name}`);
              }),
            );
          const contained = (items: ReturnType<typeof shown>) =>
            items.forEach(({ name, element, box }) => {
              if (box.left < 18 || box.right > viewport - 18)
                issues.push(`${name} leaves the page padding`);
              if (
                getComputedStyle(element).display !== 'inline' &&
                element.scrollWidth > element.clientWidth + 1
              )
                issues.push(`${name} is clipped`);
            });

          const header = [
            ...shown('header .identity'),
            ...shown('header nav ul a'),
            ...shown('.locale-switch'),
            ...shown('.theme-switch'),
            ...shown('.menu-toggle'),
          ];
          disjoint(header);
          contained(header);
          // A single header row: no wrapped navigation labels.
          if (rect('.header').height > 80) issues.push('header wrapped');
          for (const { name, box } of shown('header nav ul a'))
            if (innerWidth > 760 && box.height > 32)
              issues.push(`${name} wraps`);

          const copy = rect('.hero-copy');
          const art = rect('.hero-art');
          if (!(copy.right <= art.left + 1 || copy.bottom <= art.top + 1))
            issues.push('hero copy and visualization overlap');
          if (innerWidth > 900 && copy.right > art.left + 1)
            issues.push('desktop hero is not two columns');
          if (art.left < 18 || art.right > viewport - 18)
            issues.push('visualization leaves the page padding');
          contained(shown('.hero h1, .hero-copy p, .hero-actions .button'));
          disjoint(shown('.hero-actions .button'));

          const footer = [
            ...shown('footer .identity'),
            ...shown('footer ul a'),
            ...shown('.footer-bottom span'),
          ];
          disjoint(footer);
          contained(footer);
          disjoint(shown('.footer-grid > div'));
          const left = rect('.footer-grid').left;
          for (const selector of ['footer .identity', '.footer-bottom span'])
            if (Math.abs(rect(selector).left - left) > 1)
              issues.push(`${selector} is not aligned with the footer`);
          if (innerWidth <= 430 && rect('footer').height > 520)
            issues.push(`footer is ${rect('footer').height}px tall`);
          return issues;
        });
        expect(problems, `${theme} ${width} ${path}`).toEqual([]);
        await expect(page.locator('footer')).not.toContainText(/\d+\.\d+\.\d+/);
      }
    });
  }
}
