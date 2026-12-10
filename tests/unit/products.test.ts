import { describe, expect, it } from 'vitest';
import { products, visibleProducts } from '../../src/data/products';
import { locales } from '../../src/i18n';

describe('product ecosystem registry', () => {
  it('publishes the four approved products in order', () => {
    expect(visibleProducts(products).map((p) => p.slug)).toEqual([
      'fate',
      'trading',
      'ledger',
      'photobooth',
    ]);
    expect(products.every((p) => p.featured)).toBe(true);
  });

  it('links each product to its own subdomain over HTTPS', () => {
    for (const product of products)
      expect(product.website).toBe(`https://${product.slug}.apexvoid.net`);
  });

  it('gives each product its own accent and artwork', () => {
    expect(new Set(products.map((p) => p.theme)).size).toBe(products.length);
    expect(new Set(products.map((p) => p.art)).size).toBe(products.length);
  });

  it('keeps both languages structurally equal', () => {
    for (const { content } of products) {
      expect(content.vi.features).toHaveLength(content.en.features.length);
      for (const locale of locales)
        expect(content[locale].highlights).toHaveLength(3);
    }
  });

  it('states the limits that visitors need to know', () => {
    const text = (slug: string) => {
      const { access, languages, note, artCaption } = products.find(
        (p) => p.slug === slug,
      )!.content.en;
      return `${access} ${languages} ${note} ${artCaption}`;
    };
    expect(text('fate')).toMatch(/not scientifically established/);
    expect(text('fate')).toMatch(/Vietnamese interface/);
    expect(text('trading')).toMatch(/not financial advice/);
    expect(text('trading')).toMatch(/not market data/);
    expect(text('ledger')).toMatch(/no public sign-up/);
    expect(text('ledger')).toMatch(/synthetic/);
    expect(text('photobooth')).toMatch(/simulated camera/);
  });
});
