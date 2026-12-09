import { describe, expect, it } from 'vitest';
import { publicExternalUrl, site } from '../../src/config/site';
import { products, visibleProducts } from '../../src/data/products';
describe('public configuration', () => {
  it('uses unique internal navigation paths', () => {
    expect(new Set(site.navigation.map((item) => item.href)).size).toBe(
      site.navigation.length,
    );
    expect(site.navigation.every((item) => item.href.startsWith('/'))).toBe(
      true,
    );
  });
  it('filters hidden products and keeps required metadata', () => {
    expect(
      visibleProducts([
        ...products,
        {
          name: 'hidden',
          category: 'test',
          description: 'test',
          visible: false,
        },
      ]),
    ).toEqual(products);
    expect(
      products.every(
        (product) => product.name && product.category && product.description,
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
});
