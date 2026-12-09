import { describe, expect, it } from 'vitest';
import { dictionaries, locales } from '../../src/i18n';
import { products } from '../../src/data/products';
import { updates } from '../../src/data/updates';
import { publicExternalUrl } from '../../src/config/site';
function inspectText(value: unknown): void {
  if (typeof value === 'string') expect(value.trim().length).toBeGreaterThan(0);
  else if (Array.isArray(value)) value.forEach(inspectText);
  else if (value && typeof value === 'object')
    Object.values(value).forEach(inspectText);
}
describe('content registry', () => {
  it('contains complete, nonempty translations', () => {
    for (const locale of locales) inspectText(dictionaries[locale]);
  });
  it('has unique product identifiers and localized content', () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    for (const product of products) {
      expect(product.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      for (const locale of locales) inspectText(product.content[locale]);
      for (const link of [
        product.website,
        product.documentation,
        product.download,
        product.repository,
      ])
        if (link) expect(publicExternalUrl(link)).toBeTruthy();
    }
  });
  it('validates curated update identifiers, dates, and translations', () => {
    expect(new Set(updates.map((u) => u.slug)).size).toBe(updates.length);
    for (const update of updates) {
      expect(update.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(update.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(update.published))).toBe(false);
      for (const locale of locales) inspectText(update.content[locale]);
      for (const id of update.products ?? [])
        expect(
          products.some((p) => p.id === id && p.visibility === 'public'),
        ).toBe(true);
    }
  });
});
