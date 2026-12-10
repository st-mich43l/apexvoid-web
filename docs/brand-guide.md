# ApexVoid visual identity

**Status:** The reference-based black-hole mark is blocked pending the authoritative Image 3 source and confirmation of commercial-use rights. The earlier Singularity, Eclipse and Apex Horizon studies are retired and must not be used as substitutes. The website header and footer use a Geist Sans wordmark while the symbol is pending; browser icon links are withheld. Trademark clearance has not been performed.

## Required source geometry

Trace the supplied reference image directly when it is available. Preserve its circular event horizon, curved upper gravitational silhouette, diagonal accretion disk, lower crescent, inner detail, negative space and asymmetry. Do not invent geometry or reuse the retired concept assets as a stand-in.

The primary mark must use the signature purple palette in both themes. Light mode uses `#4C1D95`, `#7C3AED` and `#A78BFA`; dark mode uses `#6D28D9`, `#A855F7` and `#C4B5FD`. The treatment must remain recognizable without glow. Keep the background transparent. Monochrome is a secondary export only.

The wordmark is real Geist Sans text: `ApexVoid`, weight 600, restrained tracking. Do not outline or distort its letterforms. Rebuild horizontal and stacked lockups, favicons, touch icon and social artwork from the approved reference geometry after receipt.

## Artwork and product imagery

The hero is original transparent raster artwork, delivered as AVIF and WebP in `public/brand/`. It is separate from the compact logo and is composited into both theme backgrounds. Social artwork is maintained in `og-image.svg` and `og-image.png`.

Photobooth product imagery consists of real application screenshots from the product repository. The screenshots show demo mode, a simulated camera and sample content; captions and alt text retain that context. These images do not claim to show a live physical camera or real event photos.

## Color

| Role           | Cosmic Void | Cosmic Dawn |
| -------------- | ----------- | ----------- |
| Page           | `#09090B`   | `#FAFAFA`   |
| Surface        | `#111113`   | `#FFFFFF`   |
| Raised surface | `#18181B`   | `#F4F4F5`   |
| Text           | `#FAFAFA`   | `#18181B`   |
| Muted text     | `#A1A1AA`   | `#52525B`   |
| Accent         | `#A78BFA`   | `#7C3AED`   |

Theme tokens live in `src/styles/global.css`. Keep surfaces neutral and reserve purple for the logo, primary action and focused interactive states.

## Typography

The interface uses Geist Sans variable WOFF2 files from Fontsource 5.3.1, with Latin and Vietnamese subsets. Geist Mono is reserved for genuine technical metadata such as the release version. Both type families are OFL licensed; their notices are kept in `public/fonts/`. Satoshi was evaluated from Fontshare, but its distribution terms do not permit including its files in this public source repository, so the brief's OFL fallback is used.

The CSS defines local subset faces with `font-display: swap` and preloads the critical Latin Geist Sans face. Use the type tokens in `src/styles/global.css`; do not add one-off sizes or decorative mono labels. Vietnamese headlines use language-specific tracking to preserve diacritics and comfortable line breaks.

## Files

- Legacy mark studies: `public/brand/apexvoid-mark*.svg`, `apexvoid-logo-*.svg`, `concept-*.svg` and `brand-presentation.*` are retired pending reference-based replacement; do not use them as current identity assets.
- Hero and social: `singularity-hero.avif`, `singularity-hero.webp`, `og-image.svg`, `og-image.png`. Social artwork currently uses type and hero art without a symbol.
- Browser icons are temporarily omitted until the reference can be traced accurately.
- Local fonts and notices: `public/fonts/`
