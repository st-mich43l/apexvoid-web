# ApexVoid visual identity

**Status:** The black-hole mark traced from the owner-supplied reference is in use in the header, footer and browser icon. Trademark clearance has not been performed.

## Geometry

The canonical path lives in `src/lib/brand/mark.ts`. It keeps the reference's curved upper gravitational silhouette, diagonal accretion disk, event horizon, lower crescent and negative space. Do not redraw it. A unit test checks that the favicon and mark exports carry the same path.

Every lockup renders exactly one inline SVG and one wordmark. Themes change the gradient stop colors and the wordmark foreground only; never add a second themed image, a background image or a pseudo-element logo.

| Token            | Cosmic Void | Cosmic Dawn |
| ---------------- | ----------- | ----------- |
| `--brand-start`  | `#7C3AED`   | `#5B21B6`   |
| `--brand-middle` | `#A855F7`   | `#7C3AED`   |
| `--brand-end`    | `#C4B5FD`   | `#A78BFA`   |

The symbol is 44px wide with an 11px gap and 23px wordmark; below 761px it is 36px, 9px and 21px. The wordmark is real Geist Sans text: `ApexVoid`, weight 600.

## Artwork and product imagery

The homepage black hole is generated at runtime; see [`visual-architecture.md`](visual-architecture.md). No raster galaxy artwork is used on the site. Social artwork is maintained in `og-image.svg` and `og-image.png`.

Product imagery is screenshots of the real products, shown unaltered in a window on a stage in the product's colour. Captions and alternative text say where the data comes from: made-up birth details, teaching material, an invented ledger or a simulated camera. See [`product-media.md`](product-media.md).

## Product accents

| Accent   | Product    | Deep      | Primary   | Light     | Stage pattern |
| -------- | ---------- | --------- | --------- | --------- | ------------- |
| Amethyst | Fate       | `#4C1D95` | `#7C3AED` | `#A78BFA` | Rings         |
| Emerald  | Trading    | `#064E3B` | `#059669` | `#34D399` | Chart grid    |
| Sapphire | Ledger     | `#1E3A8A` | `#2563EB` | `#60A5FA` | Ruled lines   |
| Rose     | Photobooth | `#881337` | `#E11D48` | `#FB7185` | Studio light  |

## Color

| Role           | Cosmic Void | Cosmic Dawn |
| -------------- | ----------- | ----------- |
| Page           | `#09090B`   | `#FAFAFA`   |
| Surface        | `#111113`   | `#FFFFFF`   |
| Raised surface | `#18181B`   | `#F4F4F5`   |
| Text           | `#FAFAFA`   | `#18181B`   |
| Muted text     | `#A1A1AA`   | `#52525B`   |
| Accent         | `#A78BFA`   | `#7C3AED`   |

Theme tokens live in `src/styles/global.css`. Keep surfaces neutral and reserve purple for the logo, primary action and focused interactive states. Product accents (amethyst, emerald, sapphire, rose) apply only inside that product's own panel, page and menu marker; they never recolor the logo or global navigation. See [`product-ecosystem.md`](product-ecosystem.md).

## Typography

The interface uses Geist Sans variable WOFF2 files from Fontsource 5.3.1, with Latin and Vietnamese subsets. Geist Mono is reserved for genuine technical metadata such as the release version. Both type families are OFL licensed; their notices are kept in `public/fonts/`. Satoshi was evaluated from Fontshare, but its distribution terms do not permit including its files in this public source repository, so the brief's OFL fallback is used.

The CSS defines local subset faces with `font-display: swap` and preloads the critical Latin Geist Sans face. Use the type tokens in `src/styles/global.css`; do not add one-off sizes or decorative mono labels. Vietnamese headlines use language-specific tracking to preserve diacritics and comfortable line breaks.

## Files

- Mark exports: `public/brand/apexvoid-mark.svg`, `apexvoid-mark-dark.svg`, `apexvoid-mark-light.svg` and `public/favicon.svg`.
- Retired studies, not current identity assets: `public/brand/apexvoid-logo-*.svg`, `apexvoid-mark-simple.svg`, `apexvoid-mark-monochrome.svg`, `concept-*.svg` and `brand-presentation.*`.
- Social: `og-image.svg`, `og-image.png`. It uses type and artwork without the symbol.
- Local fonts and notices: `public/fonts/`
