import type { Product } from '../data/products';
import type { Locale } from '../i18n';

/**
 * Structured data limited to facts held in the registry: no ratings, reviews,
 * prices or availability.
 */
export function productStructuredData(
  product: Product,
  locale: Locale,
  page: URL,
): object[] {
  const origin = import.meta.env.SITE;
  if (!origin) return [];
  const url = new URL(page.pathname, origin).href;
  const home = locale === 'vi' ? '/vi/' : '/';
  const software = product.schemaType !== 'WebSite';
  return [
    {
      '@context': 'https://schema.org',
      '@type': product.schemaType,
      name: product.name,
      ...(product.officialName !== product.name && {
        alternateName: product.officialName,
      }),
      description: product.content[locale].description,
      url: product.website,
      mainEntityOfPage: url,
      ...(software &&
        product.platforms && {
          operatingSystem: product.platforms.join(', '),
        }),
      ...(product.download && { downloadUrl: product.download }),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { name: 'ApexVoid', path: home },
        {
          name: locale === 'vi' ? 'Sản phẩm' : 'Products',
          path: `${home}products/`,
        },
        { name: product.name, path: page.pathname },
      ].map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        item: new URL(item.path, origin).href,
      })),
    },
  ];
}
