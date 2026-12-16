import { founder } from '../data/founder';
import type { Locale } from '../i18n';

/**
 * Structured data for the founder page. The person is the one the personal
 * portfolio describes, and that site is named as the person's address.
 */
export function founderStructuredData(
  locale: Locale,
  url: URL | undefined,
  crumbs: { home: string; portfolio: string },
): object[] {
  if (!url) return [];
  const { identity } = founder;
  const person = {
    '@type': 'Person',
    name: identity.displayName,
    alternateName: [identity.vietnameseName, identity.handle],
    jobTitle: founder.localized[locale].headline,
    url: identity.canonicalUrl,
    sameAs: [
      identity.canonicalUrl,
      ...founder.professionalLinks.map((link) => link.url),
    ],
  };
  const home = new URL(locale === 'vi' ? '/vi/' : '/', url).href;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: url.href,
      inLanguage: locale,
      mainEntity: person,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: founder.ecosystem.name,
      url: founder.ecosystem.url,
      founder: person,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: crumbs.home, item: home },
        {
          '@type': 'ListItem',
          position: 2,
          name: crumbs.portfolio,
          item: url.href,
        },
      ],
    },
  ];
}
