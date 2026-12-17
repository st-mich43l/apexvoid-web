# ApexVoid Web

<p align="left">
  <a href="https://github.com/st-mich43l/apexvoid-web/actions/workflows/release.yml"><img src="https://github.com/st-mich43l/apexvoid-web/actions/workflows/release.yml/badge.svg?branch=master" alt="Production release status"></a>
  <img src="https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white" alt="Astro 7">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="Strict TypeScript">
  <img src="https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white" alt="Node.js 22">
  <img src="https://img.shields.io/badge/English-English%20%2B%20Vietnamese-176B87" alt="English and Vietnamese">
  <a href="https://apexvoid.net"><img src="https://img.shields.io/badge/Website-apexvoid.net-7C5CFC?logo=googlechrome&logoColor=white" alt="ApexVoid website"></a>
</p>

The static, bilingual public gateway to ApexVoid. Astro, strict TypeScript and Tailwind generate HTML without a client framework; Nginx serves the output as a non-root container. The application version is defined in `package.json`.

**Live site:** [apexvoid.net](https://apexvoid.net) · **Languages:** English and Vietnamese · **Running version:** [apexvoid.net/version.json](https://apexvoid.net/version.json)

## What this project includes

- Static, localized routes for the homepage, products, product details, portfolio, architecture, about, contact and not-found pages.
- A founder page at `/portfolio/`, built from a reviewed snapshot of the personal portfolio. See [the founder portfolio](docs/founder-portfolio.md).
- Architecture diagrams of the ecosystem and its products, drawn as native SVG from typed data. See [their sources](docs/architecture-sources.md).
- A four-product ecosystem (Fate, Trading, Ledger, Photobooth) generated from one typed registry. See [the product ecosystem](docs/product-ecosystem.md).
- Responsive light, dark and system themes, with the saved preference applied before first paint.
- A procedural black hole drawn by a WebGL 2 shader on the homepage, with a CSS fallback. See [the visual architecture](docs/visual-architecture.md).
- Local Geist Sans and Geist Mono fonts with Vietnamese glyph coverage; responsive AVIF/WebP screenshots of all four products ([sources](docs/product-media.md)).
- Search metadata, canonical URLs, reciprocal language links, social cards, `robots.txt` and an XML sitemap in production builds.
- Privacy-conscious defaults: no analytics, tracking, cookies, backend or form submission.
- Non-root production container served by Nginx on port 8080, designed for the existing `routing` network and deployment workflow.

## Routes

| English                 | Tiếng Việt                 |
| ----------------------- | -------------------------- |
| `/`                     | `/vi/`                     |
| `/products/`            | `/vi/products/`            |
| `/products/fate/`       | `/vi/products/fate/`       |
| `/products/trading/`    | `/vi/products/trading/`    |
| `/products/ledger/`     | `/vi/products/ledger/`     |
| `/products/photobooth/` | `/vi/products/photobooth/` |
| `/portfolio/`           | `/vi/portfolio/`           |
| `/architecture/`        | `/vi/architecture/`        |
| `/about/`               | `/vi/about/`               |
| `/contact/`             | `/vi/contact/`             |

Updates are intentionally unpublished until verified content exists. Product visibility is controlled in the typed registry; it is not a security boundary.

## Development and checks

Use Node.js 22.23.4 or later in the Node 22 line and pnpm 12.28.0. Enable Corepack, then:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm format:check && pnpm lint && pnpm check && pnpm test
SITE_ENV=production SITE_URL=https://apexvoid.net pnpm build
pnpm test:artifacts && pnpm test:budgets
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright serves the built files locally; it does not build them. Privacy, preview, browser compatibility, screenshot and container checks are in [testing](docs/testing.md).

## Content and design

`src/i18n/index.ts` defines the typed English and Vietnamese dictionaries and route helpers. English URLs remain at `/`; Vietnamese routes use `/vi/`. Add every new translation in both dictionaries; unit tests check dictionary shape and nonempty content. Shared page views live in `src/views`, and route wrappers in `src/pages` avoid duplicated page bodies. The language selector retains the current page, query and fragment when JavaScript is enabled.

`src/data/products.ts` holds the typed registry. Give each public product a unique ID and slug, localized text, visibility, order and featured state. Add only verified public links and facts. Public products produce localized detail routes; private, unlisted and archived entries are excluded. Never store secrets, personal financial details, or private operational data in this public repository: visibility is not access control.

`src/data/updates.ts` holds intentionally curated updates with ISO dates, visibility and both translations. No public entries are currently configured, so updates routes and navigation are absent. The privacy fixture test builds an isolated copy with hidden data and checks generated files. Do not publish unverified announcements.

Brand assets and usage rules are in `public/brand/` and `docs/brand-guide.md`; trademark clearance has not been performed. Theme tokens, typography, motion and responsive rules live in `src/styles/global.css`; product accents and layouts in `src/styles/products.css`. Light, dark and system preferences are stored locally and applied before first paint by the same-origin boot script in `src/layouts/Base.astro`. It uses the existing same-origin CSP allowance; CSP has not been loosened. Geist Sans and Geist Mono use locally hosted OFL WOFF2 subsets with Vietnamese glyph coverage and license notices in `public/fonts/`. Local images have descriptive alt text and intrinsic dimensions. Product visuals are screenshots of the real applications, taken with made-up, published, invented or simulated data and captioned accordingly; see [product media](docs/product-media.md).

## SEO and environment

Builds default to preview: `noindex`, disallowing `robots.txt`, and no canonical URLs or sitemap. Production requires `SITE_ENV=production` and `SITE_URL=https://apexvoid.net` **at build time**; runtime variables cannot alter static metadata. The production build emits canonical and reciprocal hreflang links, social metadata, sitemap and indexable robots directives. Robots directives are not access controls. See `.env.example`.

## Deployment and operations

The approved production image must use the build arguments above and join the existing external `routing` network as `apexvoid-web`, listening on port 8080 without publishing a host port. `deployment-template/docker-compose.yml.j2` is consumed by the existing `deploy_image` Ansible role. The corresponding Ansible project registration and reusable action changes must be merged before using `.github/workflows/release.yml`. The `production` environment applies any native GitHub environment protection rules configured by the owner. Configure required reviewers if manual approval is desired; without reviewers the validated master push deploys automatically. Verify branch protection and existing secrets before release.

The release requires two repository-level Actions secrets (or organization secrets explicitly available to this repository):

- `DOCKERHUB_TOKEN`: Docker Hub access token for `mich43l` with permission to push `mich43l/apexvoid-web`.
- `ANSIBLE_VAULT_PASSWORD`: the password for the existing `ansible-library` Vault.

Configure them under repository Settings → Secrets and variables → Actions. Secrets scoped only to the `production` environment are not forwarded by the separate reusable-workflow caller. The release checks both secret names for nonempty values before building; it never prints their values. If either is missing, configure it and rerun the failed release from Actions or dispatch a new release on `master`.

The release workflow runs automatically on pushes to `master` (including merged PRs) and also supports manual dispatch from `master`. It runs the `CI` workflow as its validation step, so `CI` does not run separately on pushes to `master`. It deploys the scanned image by digest, then verifies that the new version, commit and digest are what is live; the other products' health is reported and only a new failure fails the run. No production deployment is performed by a pull request. Verification and rollback are described in [operations](docs/operations.md).

Routing handles TLS and HTTP-to-HTTPS redirects. Verify DNS, certificate coverage and renewal and the existing product services before and after release. If the apex returns 502, check that the website container is healthy on the shared network under the expected alias. Do not change email or DNS records as part of the website deployment. Long-term ownership, synchronization and incident procedures are in [maintenance](docs/maintenance.md).

No tracking, analytics, form submission, cookies or backend are introduced by this site. The public contact channels are the ones listed in `src/config/site.ts`, approved by the owner. No legal text has been approved. The repository has no selected license.

## Performance and image notes

Measurements, budgets and known gaps are in [performance](docs/performance.md). The Docker build upgrades runtime Alpine packages to pick up security fixes. Because the base image tags and Alpine package repository can change, identical source revisions are not guaranteed to produce byte-identical images. Record and deploy the scanned image digest; do not treat a rebuild as the same artifact.
