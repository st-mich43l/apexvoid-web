# Visual QA

These captures document the redesign at desktop and mobile widths in both themes.

## Before

`before/master-cf341cf/` contains the 14 public page captures from the local build of master at `cf341cf`. That version only supported the dark theme, so the before set has no light captures. The production hostname could not be resolved from the build environment during this work, so these are repository-baseline screenshots, not captures of the live site.

## After

`after/1.1.0/` contains 28 full-page captures from the production build for v1.1.0:

- Home, products, Photobooth, about, contact, and 404 in English at desktop and mobile sizes in both themes.
- Vietnamese home at desktop size and Vietnamese Photobooth at mobile size in both themes.

Captures were taken after local fonts finished loading. The redesigned pages were visually checked at desktop and mobile sizes in both themes. Automated E2E checks also verify responsive layouts, route rendering, image loading, accessibility, language links, and theme behavior.

## Lighthouse

Mobile Lighthouse against the production build scored Performance 99, Accessibility 100, Best Practices 100, and SEO 100. The static production artifact was served from a local Python HTTP server; this is a build-level measurement, not a field measurement of apexvoid.net. Lighthouse did not provide a field INP value.
