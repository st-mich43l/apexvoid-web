import { existsSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { publicExternalUrl, site } from '../../src/config/site';
import {
  products,
  visibleProducts,
  type ProductMedia,
} from '../../src/data/products';
import { dictionaries, locales } from '../../src/i18n';

const mediaOf = (product: (typeof products)[number]): ProductMedia[] => [
  product.cover,
  ...product.workflow.map((step) => step.media),
  ...product.gallery,
];
const allMedia = products.flatMap(mediaOf);
const formats = ['avif', 'webp'] as const;

/** Every string in a value, so that no new field escapes the check. */
const strings = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : Object.values(value as object).flatMap(strings);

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

  it('has unique identifiers, accents and an unambiguous order', () => {
    for (const key of ['id', 'slug', 'name', 'order', 'theme'] as const)
      expect(new Set(products.map((p) => p[key])).size).toBe(products.length);
  });

  it('publishes nothing that is not public', () => {
    for (const visibility of ['private', 'unlisted', 'archived'] as const)
      expect(visibleProducts([{ ...products[0], visibility }])).toEqual([]);
  });

  it('leaves no text empty in either language', () => {
    for (const product of products) {
      for (const locale of locales)
        for (const value of strings(product.content[locale]))
          expect(value.trim(), `${product.slug} ${locale}`).not.toBe('');
      for (const step of product.workflow)
        for (const value of strings([step.title, step.text]))
          expect(value.trim(), product.slug).not.toBe('');
      expect(product.platforms.length, product.slug).toBeGreaterThan(0);
    }
  });

  it('keeps both languages structurally equal', () => {
    for (const { content, slug } of products) {
      for (const key of ['features', 'start'] as const)
        expect(content.vi[key], `${slug} ${key}`).toHaveLength(
          content.en[key].length,
        );
      for (const locale of locales)
        expect(content[locale].highlights).toHaveLength(3);
    }
  });

  it('gives every product its own title and description', () => {
    for (const locale of locales)
      for (const key of ['short', 'headline', 'description'] as const)
        expect(new Set(products.map((p) => p.content[locale][key])).size).toBe(
          products.length,
        );
  });

  it('classifies how each product is reached', () => {
    expect(Object.fromEntries(products.map((p) => [p.slug, p.access]))).toEqual(
      {
        fate: 'web',
        trading: 'knowledge',
        ledger: 'account',
        photobooth: 'download',
      },
    );
    for (const locale of locales)
      for (const product of products)
        expect(
          dictionaries[locale].product.accessLabels[product.access],
        ).not.toMatch(/\b(live|available|free|enterprise)\b/i);
  });

  it('states the limits that visitors need to know', () => {
    const text = (slug: string) => {
      const product = products.find((p) => p.slug === slug)!;
      const { access, languages, note } = product.content.en;
      return [
        access,
        languages,
        note,
        ...mediaOf(product).map((media) => media.caption.en),
      ].join(' ');
    };
    expect(text('fate')).toMatch(/not scientifically established/);
    expect(text('fate')).toMatch(/Vietnamese interface/);
    expect(text('fate')).toMatch(/Made-up birth details/);
    expect(text('trading')).toMatch(/not financial advice/);
    expect(text('ledger')).toMatch(/no public sign-up/);
    expect(text('ledger')).toMatch(/invented/);
    expect(text('photobooth')).toMatch(/simulated camera/);
  });
});

describe('product actions', () => {
  it('names one primary and one secondary action per product', () => {
    expect(
      products.map((p) => [
        p.content.en.primary.label,
        p.content.en.secondary.label,
      ]),
    ).toEqual([
      ['Open Fate', 'Explore features'],
      ['Explore Knowledge Base', 'About Trading Bot'],
      ['Open Ledger', 'Learn about Ledger'],
      ['Download for Windows', 'Explore documentation'],
    ]);
  });

  it("starts on the product's own site, over HTTPS", () => {
    for (const product of products) {
      expect(product.website).toBe(`https://${product.slug}.apexvoid.net`);
      for (const locale of locales) {
        const { primary, secondary } = product.content[locale];
        expect(new URL(primary.href).origin).toBe(product.website);
        if (secondary.href.startsWith('#'))
          expect(secondary.href).toBe('#features');
        else expect(publicExternalUrl(secondary.href)).toBeDefined();
      }
    }
  });

  it('links only to HTTPS destinations without credentials', () => {
    const links = [
      ...products.flatMap((p) => [
        p.website,
        p.documentation,
        p.download,
        p.repository,
      ]),
      ...site.contacts
        .map((contact) => contact.href as string)
        .filter((href) => !href.startsWith('mailto:')),
    ].filter((link) => link !== undefined);
    for (const link of links)
      expect(publicExternalUrl(link), link).toBeDefined();
  });
});

describe('product media', () => {
  it('has every published width in both formats, at the stated size', async () => {
    for (const media of allMedia) {
      expect(media.width).toBe(media.widths.at(-1));
      for (const width of media.widths)
        for (const format of formats) {
          const path = `public${media.base}-${width}.${format}`;
          expect(existsSync(path), path).toBe(true);
          const size = await sharp(path).metadata();
          expect(size.width, path).toBe(width);
          expect(
            Math.abs(size.height! - (media.height * width) / media.width),
            path,
          ).toBeLessThanOrEqual(1);
        }
    }
  });

  it('keeps every file small', () => {
    for (const media of allMedia)
      for (const width of media.widths)
        for (const [format, ceiling] of [
          ['avif', 60_000],
          ['webp', 90_000],
        ] as const) {
          const path = `public${media.base}-${width}.${format}`;
          expect(statSync(path).size, path).toBeLessThanOrEqual(ceiling);
        }
  });

  it('describes every image in both languages', () => {
    for (const media of allMedia)
      for (const locale of locales) {
        expect(media.alt[locale].length, media.base).toBeGreaterThan(20);
        expect(media.caption[locale].length, media.base).toBeGreaterThan(5);
      }
  });

  // Everything under public/ is published whether or not a page uses it.
  it('publishes no file that no visible product refers to', () => {
    const expected = new Set(
      visibleProducts(products)
        .flatMap(mediaOf)
        .flatMap((media) =>
          media.widths.flatMap((width) =>
            formats.map((format) => `public${media.base}-${width}.${format}`),
          ),
        ),
    );
    const published = readdirSync('public/images/products', {
      recursive: true,
      withFileTypes: true,
    })
      .filter((entry) => entry.isFile())
      .map((entry) => `${entry.parentPath}/${entry.name}`);
    expect(published.sort()).toEqual([...expected].sort());
  });

  it("keeps each product's images in its own directory", () => {
    for (const product of products)
      for (const media of mediaOf(product))
        expect(media.base).toMatch(
          new RegExp(`^/images/products/${product.slug}/[a-z-]+$`),
        );
  });
});
