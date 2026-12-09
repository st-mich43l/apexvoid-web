# Architectural decisions

- Astro generates static HTML; the only site JavaScript controls the mobile menu. Tailwind uses its official Vite integration.
- Product data is typed and centralized. Visibility is a presentation control and must never be relied on to protect sensitive information.
- Indexing is opt-in at build time with a verified HTTPS origin. Preview builds do not generate a sitemap or canonical URLs.
- Nginx serves the static output without a Node.js runtime. Missing routes return 404 rather than falling back to the homepage.
- The typographic wordmark is temporary; no official logo or contact details were supplied.
