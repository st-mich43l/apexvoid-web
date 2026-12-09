# Architectural decisions

- Astro generates static HTML; the only site JavaScript handles mobile navigation and preserving URL state during language switching. Tailwind uses its Vite integration.
- English and Vietnamese share page views and typed dictionaries. Both translations are required for products and updates.
- Public products and curated updates are filtered before rendering; visibility is not a security boundary and private information must not enter the repository.
- Indexing is opt-in at build time with an HTTPS origin. Preview builds do not generate a sitemap or canonical URLs.
- Unprivileged Nginx serves the static output and localized HTTP 404 responses without a Node.js runtime.
- The typographic wordmark and social image are temporary; no approved official ApexVoid logo or public contact details were supplied.
