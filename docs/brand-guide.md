# ApexVoid visual identity

**Status:** Singularity is the provisional website identity for owner review. Eclipse and Apex Horizon remain available as alternatives. Trademark clearance has not been performed.

## Logo concepts

The three marks use a black hole as the primary image while exploring distinct silhouettes:

- **Singularity (A):** solid event horizon against an asymmetric, swept accretion field. This is the current provisional website mark.
- **Eclipse (B):** an offset aperture revealed by a solid crescent shadow.
- **Apex Horizon (C):** an apex-shaped light break crossing a gravitational field.

`brand-presentation.svg` and its PNG export show dark, light, monochrome, horizontal lockup, app-icon and favicon-scale examples. Standalone marks are `concept-singularity.svg`, `concept-eclipse.svg` and `concept-apex-horizon.svg`. The website lockup is a custom vector drawing, not text rendered in the interface typeface. Use the mark without glow; the core must remain a visible cutout.

## Artwork and product imagery

The hero is original transparent raster artwork, delivered as AVIF and WebP in `public/brand/`. It is separate from the compact logo and is composited into both theme backgrounds. Social artwork is maintained in `og-image.svg` and `og-image.png`.

Photobooth product imagery consists of real application screenshots from the product repository. The screenshots show demo mode, a simulated camera and sample content; captions and alt text retain that context. These images do not claim to show a live physical camera or real event photos.

## Color

| Role           | Cosmic Void | Cosmic Dawn |
| -------------- | ----------- | ----------- |
| Page           | `#07070B`   | `#F8F8FC`   |
| Surface        | `#101019`   | `#FFFFFF`   |
| Raised surface | `#181725`   | `#F0EDF8`   |
| Text           | `#F5F5F7`   | `#15131D`   |
| Muted text     | `#A6A4B5`   | `#666277`   |
| Accent         | `#A58AFF`   | `#6D28D9`   |

Theme tokens live in `src/styles/global.css`. The light and dark themes are art-directed separately while sharing the same type system and identity geometry.

## Typography

The interface uses Geist Sans variable WOFF2 files from Fontsource 5.3.1, with Latin and Vietnamese subsets. Geist Mono is reserved for genuine technical metadata such as the release version. Both type families are OFL licensed; their notices are kept in `public/fonts/`. Satoshi was evaluated from Fontshare, but its distribution terms do not permit including its files in this public source repository, so the brief's OFL fallback is used.

The CSS defines local subset faces with `font-display: swap` and preloads the critical Latin Geist Sans face. Use the type tokens in `src/styles/global.css`; do not add one-off sizes or decorative mono labels. Vietnamese headlines use language-specific tracking to preserve diacritics and comfortable line breaks.

## Files

- Marks and lockups: `public/brand/apexvoid-mark*.svg`, `apexvoid-logo-*.svg`, `apexvoid-wordmark.svg`
- Concept review: `public/brand/concept-*.svg`, `brand-presentation.svg`, `brand-presentation.png`
- Hero and social: `singularity-hero.avif`, `singularity-hero.webp`, `og-image.svg`, `og-image.png`
- Browser icons: `public/favicon.svg`, `public/apple-touch-icon.png`
- Local fonts and notices: `public/fonts/`
