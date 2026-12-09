# ApexVoid website

The public gateway to the ApexVoid ecosystem. This repository builds a static, accessible website with Astro, TypeScript and Tailwind CSS. It does not include a backend or client framework.

## Development

Use Node.js 22.12 or newer and pnpm 12.28.0 (the version is declared in `package.json`). Enable Corepack or install pnpm, then:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Commands: `pnpm build`, `pnpm preview`, `pnpm check`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm test:privacy`, and `pnpm test:e2e`. Install Chromium for browser tests with `pnpm exec playwright install chromium`. Browser tests use the production build, so run `pnpm build` first. To format files, run `pnpm format`.

## Configuration and content

`src/config/site.ts` holds brand text, navigation and verified contact links. Contact links may be HTTPS URLs or `mailto:` addresses; do not add unverified destinations. `src/data/products.ts` is the typed product registry. Add a product with a name, category, description and visibility; lifecycle status, product logo and screenshot, and public HTTPS website, documentation and download links are optional. Images require a local public path, descriptive alternative text, width and height. Never put secrets or private product details in this repository: filtering controls presentation, not confidentiality.

`src/styles/global.css` holds the visual tokens and components. The current wordmark is typographic and can be replaced when official assets are supplied. Put public assets in `public/`, and supply meaningful alternative text and dimensions for content images.

Preview builds deliberately emit `noindex` and a disallowing `robots.txt`, with no canonical URLs or sitemap. For an approved production origin, set `SITE_ENV=production` and `SITE_URL` to the verified HTTPS origin at build time (see `.env.example`); production builds reject a missing or malformed origin and generate canonical URLs and a sitemap. Environment variables must be passed to the build process, not only to the running container. Preview access should also be restricted at the hosting layer; robots directives are not access control.

## Production and Docker

```sh
pnpm build
pnpm preview
# Preview configuration, served on localhost:8080
docker compose up --build
# Production metadata (replace with the verified origin)
docker build --build-arg SITE_ENV=production --build-arg SITE_URL=https://your-domain.example -t apexvoid-web .
```

The multi-stage image builds static files and serves them from unprivileged Nginx on port 8080. Nginx returns a real 404 for missing routes, sends static security headers, and caches fingerprinted Astro assets. TLS and edge routing are responsibilities of the deployment environment.

## Structure

- `src/pages`: static routes and robots endpoint.
- `src/layouts`, `src/components`: shared layout and presentation.
- `src/config`, `src/data`: site settings and typed product registry.
- `src/styles`: visual tokens and responsive styling.
- `public`: static assets.
- `tests`: unit and browser tests.
- `docker`, `.github/workflows`: runtime and CI configuration.

## AV-WEB-2 integration

Confirm the public domain, approved contact channels, official brand assets, and any public product URLs and lifecycle states. Then integrate the image with ApexVoid routing, the VPS and Ansible deployment library, add TLS at the edge, and define a container publishing and deployment workflow. This repository does not deploy or modify infrastructure. No license has been selected.

## Local performance measurement

On 9 December 2026, Lighthouse 13.7.0 audited a production-mode build served
locally using Python's HTTP server and headless Chromium 159. The CLI used its
default mobile emulation and simulated throttling (150 ms RTT, approximately
1.6 Mbps and 4× CPU slowdown). One run measured performance 95, accessibility
100, best practices 100 and SEO 100, with LCP 0.8 s and CLS 0. An earlier run
on the same host measured performance 89, so treat these results as variable
local measurements, not a guarantee for real users or a deployed environment.
