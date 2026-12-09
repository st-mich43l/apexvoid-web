export const site = {
  name: 'ApexVoid',
  tagline: 'Beyond Boundaries. Into the Void.',
  description: 'Independent technology, engineered with purpose.',
  navigation: [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/products/' },
    { label: 'About', href: '/about/' },
    { label: 'Contact', href: '/contact/' },
  ],
  // Add only verified public contact destinations.
  contacts: [] as { label: string; href: string }[],
} as const;

export function publicExternalUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function publicContactUrl(value: string): string | undefined {
  if (/^mailto:[^\s@?&#]+@[^\s@?&#]+$/i.test(value)) return value;
  return publicExternalUrl(value);
}
