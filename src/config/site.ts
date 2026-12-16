export const site = {
  name: 'ApexVoid',
  tagline: 'Beyond Boundaries. Into the Void.',
  description: 'Independent technology, engineered with purpose.',
  navigation: [
    { key: 'home', href: '/' },
    { key: 'products', href: '/products/' },
    { key: 'portfolio', href: '/portfolio/' },
    { key: 'architecture', href: '/architecture/' },
    { key: 'about', href: '/about/' },
    { key: 'contact', href: '/contact/' },
  ],
  // Add only verified public contact destinations.
  contacts: [
    {
      kind: 'email',
      label: 'Email',
      handle: 'admin@apexvoid.net',
      href: 'mailto:admin@apexvoid.net',
    },
    {
      kind: 'github',
      label: 'GitHub',
      handle: 'st-mich43l',
      href: 'https://github.com/st-mich43l',
    },
    {
      kind: 'hackthebox',
      label: 'Hack The Box',
      handle: 'Mich43l',
      href: 'https://profile.hackthebox.com/profile/01a27e1b-0627-7e04-9ec8-503a06846b97',
    },
    {
      kind: 'linkedin',
      label: 'LinkedIn',
      handle: 'in/mich43l',
      href: 'https://www.linkedin.com/in/mich43l',
    },
    {
      kind: 'telegram',
      label: 'Telegram',
      handle: '@st_mich43l',
      href: 'https://t.me/st_mich43l',
    },
    {
      // The label shown for this one comes from the dictionaries.
      kind: 'channel',
      label: 'Trading channel',
      handle: '@apexvoidtrading',
      href: 'https://t.me/apexvoidtrading',
    },
  ],
} as const;

export type ContactKind = (typeof site.contacts)[number]['kind'];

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
