# Architectural decisions

- Astro generates static HTML. Site JavaScript handles the theme preference, mobile navigation, URL state during language switching and the homepage canvas. Tailwind uses its Vite integration.
- The homepage black hole is a WebGL 2 shader without a graphics library. The earlier Canvas 2D particle drawing could not reach the quality the owner asked for. The star field stays on Canvas 2D.
- The disk takes its colors from the owner's reference render (cream, peach, slate), not the brand violet, which stays available as `palette.brand`. The light theme remains violet.
- The disk volume is marched once per canvas size and cached, because only the gas moves. Frames then cost a few milliseconds.
- Product copy lives in the registry, not in components or dictionaries, so one entry drives every surface. Dictionaries hold only the shared interface labels.
- Product artwork is static SVG or screenshots with a one-time reveal. No second Canvas engine and no looping motion, so no further pause control is needed.
- English and Vietnamese share page views and typed dictionaries. Both translations are required for products and updates.
- Public products and curated updates are filtered before rendering; visibility is not a security boundary and private information must not enter the repository.
- Indexing is opt-in at build time with an HTTPS origin. Preview builds do not generate a sitemap or canonical URLs.
- Unprivileged Nginx serves the static output and localized HTTP 404 responses without a Node.js runtime. It compresses text, marks fingerprinted assets immutable and everything else for revalidation, and sends relative redirects, because the router's public scheme and port are not its own.
- A release is verified by identity (version, commit and image digest), not by a 200. Other products' health is observed, and only a failure that is new fails a run. See [operations](operations.md).
- The brand mark is traced from the owner's reference; the social image is temporary. Public contact details are owner-approved entries in `src/config/site.ts`; they appear in the footer and on the contact page, not in the header.
