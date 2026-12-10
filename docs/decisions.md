# Architectural decisions

- Astro generates static HTML. Site JavaScript handles the theme preference, mobile navigation, URL state during language switching and the homepage canvas. Tailwind uses its Vite integration.
- The homepage black hole uses native Canvas 2D without a graphics library. WebGL was not needed for the intended look.
- Product copy lives in the registry, not in components or dictionaries, so one entry drives every surface. Dictionaries hold only the shared interface labels.
- Product artwork is static SVG or screenshots with a one-time reveal. No second Canvas engine and no looping motion, so no further pause control is needed.
- English and Vietnamese share page views and typed dictionaries. Both translations are required for products and updates.
- Public products and curated updates are filtered before rendering; visibility is not a security boundary and private information must not enter the repository.
- Indexing is opt-in at build time with an HTTPS origin. Preview builds do not generate a sitemap or canonical URLs.
- Unprivileged Nginx serves the static output and localized HTTP 404 responses without a Node.js runtime.
- The brand mark is traced from the owner's reference; the social image is temporary. Public contact details are owner-approved entries in `src/config/site.ts`; they appear in the footer and on the contact page, not in the header.
