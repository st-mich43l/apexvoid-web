import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { publicExternalUrl, site } from '../../src/config/site';
import {
  products,
  visibleProducts,
  type ProductImage,
} from '../../src/data/products';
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

  it('has unique identifiers and an unambiguous order', () => {
    for (const key of ['id', 'slug', 'name', 'order'] as const)
      expect(new Set(products.map((p) => p[key])).size).toBe(products.length);
  });

  it('publishes nothing that is not public', () => {
    for (const visibility of ['private', 'unlisted', 'archived'] as const)
      expect(visibleProducts([{ ...products[0], visibility }])).toEqual([]);
  });

  it('leaves no required text empty in either language', () => {
    for (const product of products)
      for (const locale of locales) {
        const { features, highlights, ...text } = product.content[locale];
        for (const value of [
          ...Object.values(text),
          ...highlights,
          ...features.flatMap((feature) => [feature.title, feature.text]),
        ])
          expect(value.trim(), `${product.slug} ${locale}`).not.toBe('');
      }
  });

  it('describes images that exist, with their size and alternative text', () => {
    const images: ProductImage[] = products.flatMap((p) => [
      ...(p.cover ? [p.cover] : []),
      ...(p.screenshots ?? []),
    ]);
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      for (const path of [image.src, image.avif])
        if (path) expect(existsSync(`public${path}`), path).toBe(true);
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      for (const locale of locales)
        expect(image.alt[locale].length, image.src).toBeGreaterThan(10);
    }
  });

  it('links only to HTTPS destinations without credentials', () => {
    const links = [
      ...products.flatMap((p) => [
        p.website,
        p.documentation,
        p.download,
        p.repository,
        p.release?.url,
      ]),
      ...site.contacts
        .map((contact) => contact.href as string)
        .filter((href) => !href.startsWith('mailto:')),
    ].filter((link) => link !== undefined);
    for (const link of links)
      expect(publicExternalUrl(link), link).toBeDefined();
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
