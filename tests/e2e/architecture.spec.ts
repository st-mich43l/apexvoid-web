import { test, expect, type Page } from '@playwright/test';
import { collectErrors, themes, useTheme } from './helpers';

const pages = {
  '/architecture/': ['ecosystem', 'infrastructure', 'delivery', 'portfolio'],
  '/products/fate/': ['fate'],
  '/products/trading/': ['trading-system', 'trading-lifecycle'],
  '/products/ledger/': ['ledger', 'ledger-bank-sync'],
  '/products/photobooth/': ['photobooth'],
};

/** Text that leaves its node, or a caption or number lying over something. */
const drawingFaults = (page: Page) =>
  page.evaluate(() => {
    const faults: string[] = [];
    const hit = (a: DOMRect, b: DOMRect) =>
      a.x < b.x + b.width &&
      b.x < a.x + a.width &&
      a.y < b.y + b.height &&
      b.y < a.y + a.height;
    const boxOf = (element: Element) =>
      (element as SVGGraphicsElement).getBBox();
    for (const article of document.querySelectorAll('article.arch')) {
      const shown = Array.from(
        article.querySelectorAll<SVGSVGElement>('.arch-svg'),
      ).filter((svg) => svg.getClientRects().length);
      if (shown.length !== 1) {
        faults.push(`${article.id}: ${shown.length} drawings shown`);
        continue;
      }
      const svg = shown[0]!;
      const width = svg.viewBox.baseVal.width;
      const nodes = Array.from(svg.querySelectorAll('[data-node]'), (node) => ({
        id: node.getAttribute('data-node')!,
        box: boxOf(node.querySelector('.arch-shape')!),
        texts: Array.from(node.querySelectorAll('text')),
      }));
      for (const node of nodes)
        for (const text of node.texts) {
          const b = boxOf(text);
          if (
            b.x < node.box.x + 3 ||
            b.x + b.width > node.box.x + node.box.width - 3 ||
            b.y < node.box.y - 1 ||
            b.y + b.height > node.box.y + node.box.height + 1
          )
            faults.push(`${article.id} ${node.id}: "${text.textContent}"`);
        }
      const captions = Array.from(
        svg.querySelectorAll('.arch-label, .arch-caption'),
      );
      const numbers = Array.from(
        svg.querySelectorAll('.arch-badge circle'),
        boxOf,
      );
      captions.forEach((caption, i) => {
        const b = boxOf(caption);
        const name = `${article.id} "${caption.textContent!.trim()}"`;
        if (b.x < 0 || b.x + b.width > width) faults.push(`${name} leaves`);
        for (const node of nodes)
          if (hit(b, node.box)) faults.push(`${name} over ${node.id}`);
        if (numbers.some((number) => hit(b, number)))
          faults.push(`${name} over a number`);
        for (const other of captions.slice(i + 1))
          if (hit(b, boxOf(other))) faults.push(`${name} over another caption`);
      });
    }
    return faults;
  });

for (const locale of ['', '/vi']) {
  test(`drawings fit at every width: ${locale || '/en'}`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    for (const [path, ids] of Object.entries(pages)) {
      await page.goto(`${locale}${path}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('article.arch')).toHaveCount(ids.length);
      for (const width of [320, 390, 768, 999, 1000, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await drawingFaults(page), `${path} at ${width}`).toEqual([]);
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
          `${path} scrolls sideways at ${width}`,
        ).toBeLessThanOrEqual(0);
        await expect(
          page.locator(`svg.arch-${width < 1000 ? 'narrow' : 'wide'}`).first(),
        ).toBeVisible();
      }
    }
    expect(errors).toEqual([]);
  });
}

test('the architecture page is reached from the header and the homepage', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.arch-svg')).toHaveCount(0);
  await page.getByRole('link', { name: 'Explore the architecture' }).click();
  await expect(page).toHaveURL('/architecture/');
  await expect(
    page.locator('header nav ul a[href="/architecture/"]'),
  ).toHaveAttribute('aria-current', 'page');
  await page.locator('.locale-switch a[lang="vi"]').click();
  await expect(page).toHaveURL('/vi/architecture/');
  await expect(page.locator('h1')).toContainText('ghép lại');
  await page
    .locator('.arch-directory a[href$="#architecture-trading-system"]')
    .click();
  await expect(page).toHaveURL(
    '/vi/products/trading/#architecture-trading-system',
  );
  await expect(page.locator('#architecture-trading-system')).toBeInViewport();
});

for (const theme of themes) {
  test(`drawings follow the ${theme} theme`, async ({ page }) => {
    await useTheme(page, theme);
    await page.goto('/architecture/');
    const colour = await page
      .locator('.arch-wide .arch-name')
      .first()
      .evaluate((element) => getComputedStyle(element).fill);
    expect(colour).toBe(
      theme === 'dark' ? 'rgb(250, 250, 250)' : 'rgb(24, 24, 27)',
    );
  });
}

test('a step is highlighted by keyboard and released by Escape', async ({
  page,
}) => {
  await page.goto('/products/trading/');
  const diagram = page.locator('#architecture-trading-system');
  const step = diagram.getByRole('button', {
    name: /execution service writes closed bars/,
  });
  await step.focus();
  await page.keyboard.press('Enter');
  await expect(step).toHaveAttribute('aria-pressed', 'true');
  await expect(diagram.locator('.arch-wide [data-link="bars"]')).toHaveClass(
    /is-on/,
  );
  await expect(
    diagram.locator('.arch-wide [data-link="market"]'),
  ).not.toHaveClass(/is-on/);
  await expect(diagram.locator('.arch-wide [data-node="redis"]')).toHaveClass(
    /is-on/,
  );
  await page.keyboard.press('Escape');
  await expect(step).toHaveAttribute('aria-pressed', 'false');
  await expect(diagram.locator('.is-on')).toHaveCount(0);
});

test('a component’s responsibility and connections can be picked out', async ({
  page,
}) => {
  await page.goto('/architecture/');
  const diagram = page.locator('#architecture-infrastructure');
  await diagram.getByText('Components and connections').click();
  const component = diagram.getByRole('button', {
    name: 'Central router',
    exact: true,
  });
  await component.click();
  await expect(diagram.locator('.arch-wide [data-link="https"]')).toHaveClass(
    /is-on/,
  );
  await diagram.getByRole('button', { name: 'Clear highlight' }).click();
  await expect(diagram.locator('.is-on')).toHaveCount(0);
  await diagram.locator('.arch-wide [data-node="router"]').hover();
  await expect(diagram.getByRole('status')).toContainText('Ends TLS');
});

test('a drawing expands without copying it, and returns', async ({ page }) => {
  await page.goto('/architecture/');
  const diagram = page.locator('#architecture-delivery');
  const expand = diagram.getByRole('button', { name: 'Expand diagram' });
  await expand.click();
  const dialog = diagram.locator('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('svg.arch-wide')).toHaveCount(1);
  await expect(diagram.locator('svg.arch-wide')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(diagram.locator('figure svg.arch-wide')).toBeVisible();
  await expect(expand).toBeFocused();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the drawing, its steps and its components are all there', async ({
    page,
  }) => {
    await page.goto('/products/ledger/');
    const diagram = page.locator('#architecture-ledger-bank-sync');
    await expect(diagram.locator('svg.arch-wide')).toBeVisible();
    await expect(diagram.locator('.arch-steps li')).toHaveCount(7);
    // Nothing that would do nothing is offered.
    await expect(diagram.getByRole('button')).toHaveCount(0);
    await diagram.getByText('Components and connections').click();
    await expect(
      diagram.getByText('it cannot move money').first(),
    ).toBeVisible();
  });
});
