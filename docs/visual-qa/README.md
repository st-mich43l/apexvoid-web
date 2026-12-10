# Visual QA

## Before and after

`after/1.1.0/` preserves the earlier accepted implementation for direct comparison. `before/master-cf341cf/` is the original repository baseline; it is not a capture of the live site because production DNS was unavailable in the build environment.

`after/1.2.0/` contains real browser screenshots from the v1.2.0 production build:

- Home hero at 1920 × 1080, 1440 × 900, 1280 × 800, 768 × 1024 and 390 × 844 in both themes.
- Vietnamese home at 390 × 844 in both themes.
- Three internally reviewed hero compositions and the typography specimen at desktop dark, desktop light and mobile widths.
- `public/brand/brand-presentation.png` shows the three logo directions, theme and monochrome examples, lockups and small-scale icons.

The hero review sheet documents the chosen immersive overlap composition alongside two alternatives. The typography specimen is documentation-only and is not emitted as a public website route.

`after/1.2.0/browser-metrics.json` records one cold local Chromium navigation at 1440 × 900: DOMContentLoaded 20 ms, load event 27 ms, LCP observer 188 ms, five same-origin resources and 205,577 transferred bytes. The static server has no TLS, compression, CDN or network throttling; these values are a local build comparison aid, not a Lighthouse score or field-user data.

## Validation

The Playwright suite checks every public route and theme, loaded local English and Vietnamese type subsets, keyboard navigation, link resolution, responsive widths, image loading, theme persistence and representative WCAG 2 AA axe rules. It captures the screenshots above from a local production build after local fonts load. A separate Astro check and production-artifact scan validate static output, SEO metadata, privacy and bundled brand assets.

Original generated hero artwork is 89.6 kB AVIF and 180.7 kB WebP. The four Photobooth interface captures total 169.3 kB AVIF and 243.5 kB WebP. The browser prefers AVIF and keeps WebP as its fallback; both formats are shipped for the transparent hero and product screenshots.
