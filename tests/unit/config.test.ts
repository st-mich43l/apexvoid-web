import { describe, expect, it } from 'vitest';
import {
  publicContactUrl,
  publicExternalUrl,
  site,
} from '../../src/config/site';
import { products, visibleProducts } from '../../src/data/products';
import { dictionaries, localePath, switchLocale } from '../../src/i18n';
import { publicUpdates, type Update } from '../../src/data/updates';
import { isValidProductionOrigin } from '../../src/lib/site-origin.mjs';
describe('public configuration', () => {
  it('uses unique internal navigation paths', () => {
    expect(new Set(site.navigation.map((item) => item.href)).size).toBe(
      site.navigation.length,
    );
    expect(site.navigation.every((item) => item.href.startsWith('/'))).toBe(
      true,
    );
  });
  it('filters private and unlisted products', () => {
    expect(
      visibleProducts([
        ...products,
        { ...products[0], visibility: 'private' },
        { ...products[0], visibility: 'unlisted' },
      ]),
    ).toEqual(products);
    expect(
      products.every(
        (p) => p.id && p.slug && p.content.en.short && p.content.vi.short,
      ),
    ).toBe(true);
  });
  it('accepts only HTTPS external URLs without credentials', () => {
    expect(publicExternalUrl('https://example.com')).toBe(
      'https://example.com/',
    );
    expect(publicExternalUrl('javascript:alert(1)')).toBeUndefined();
    expect(publicExternalUrl('https://user:pass@example.com')).toBeUndefined();
  });
  it('accepts only HTTPS origins without credentials, paths or queries', () => {
    expect(isValidProductionOrigin('https://example.com')).toBe(true);
    for (const value of [
      undefined,
      'http://example.com',
      'https://u:p@example.com',
      'https://example.com/path',
      'https://example.com/?q=1',
      'https://example.com/#x',
      'invalid',
    ]) {
      expect(isValidProductionOrigin(value)).toBe(false);
    }
  });
  it('allows valid public contact destinations', () => {
    expect(publicContactUrl('mailto:team@example.com')).toBe(
      'mailto:team@example.com',
    );
    expect(publicContactUrl('mailto:')).toBeUndefined();
    expect(publicContactUrl('javascript:alert(1)')).toBeUndefined();
  });
  it('uses matching translated keys and equivalent localized routes', () => {
    const keys = (value: unknown): string[] =>
      typeof value === 'string'
        ? ['string']
        : Array.isArray(value)
          ? value.flatMap(keys)
          : Object.entries(value as Record<string, unknown>)
              .sort(([a], [b]) => a.localeCompare(b))
              .flatMap(([k, v]) => [k, ...keys(v)]);
    expect(keys(dictionaries.en)).toEqual(keys(dictionaries.vi));
    expect(localePath('vi', '/products/photobooth/')).toBe(
      '/vi/products/photobooth/',
    );
    expect(switchLocale('/vi/products/photobooth/', 'en')).toBe(
      '/products/photobooth/',
    );
  });
  it('excludes draft and private updates', () => {
    const entry = {
      slug: 'test',
      published: '2026-01-01',
      content: {
        en: { title: 't', summary: 's', body: 'b' },
        vi: { title: 't', summary: 's', body: 'b' },
      },
    };
    expect(
      publicUpdates([
        { ...entry, visibility: 'public' },
        { ...entry, visibility: 'draft' },
        { ...entry, visibility: 'private' },
      ] as Update[]),
    ).toHaveLength(1);
  });
});
