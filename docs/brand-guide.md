# ApexVoid visual identity

**Status:** Proposed identity for owner review. Trademark clearance has not been performed.

## The Singularity

The mark combines an open geometric apex, its crossbar, and a swept event-horizon ring. The ring passes across a centered negative-space core. The apex reads as an A and a point of direction; the dark core is the void. The geometry uses a 120 × 120 viewBox so that all variants align to the same proportions.

Use `apexvoid-mark.svg` for presentation contexts and `apexvoid-mark-simple.svg` for navigation, favicon and other small interface contexts. The full horizontal and stacked lockups are available in dark/light variants. `apexvoid-mark-monochrome.svg` is designed for a parent document that supplies `currentColor` and `--void`.

## Clear space and scale

- Keep at least 12 viewBox units (10% of the mark width) clear on every side.
- Use the detailed mark at 24 CSS pixels or larger; use the simplified mark below 24px.
- The SVGs have been authored on a 120-unit grid. Inspect the 16, 24, 32, 48, 64, 128 and 512px rasterized sizes before exporting additional platform assets.
- Do not skew, rotate, outline, add glow, or separate the ring from the apex. Keep the center readable as negative space.

## Color

| Role           | Cosmic Void | Cosmic Dawn |
| -------------- | ----------- | ----------- |
| Page           | `#08080D`   | `#FAFAFC`   |
| Surface        | `#101018`   | `#FFFFFF`   |
| Raised surface | `#1A1826`   | `#F0EDF8`   |
| Text           | `#F4F3FA`   | `#171522`   |
| Muted text     | `#A29DAF`   | `#625E70`   |
| Primary accent | `#A78BFA`   | `#6D28D9`   |
| Orbit accent   | `#67E8F9`   | `#0E7490`   |

Use the dark artwork on dark fields and the light artwork on light fields. Keep monochrome work to one color and preserve the center cutout. The site theme colors are semantic custom properties in `src/styles/global.css`.

## Typography

The display/body pairing is Space Grotesk and Be Vietnam Pro; JetBrains Mono is reserved for technical labels. Variable WOFF2 subsets for Space Grotesk and JetBrains Mono and regular/semibold Be Vietnam Pro WOFF2 subsets are hosted locally in `public/fonts/`. The font families and Vietnamese glyphs were verified from the subsets’ `unicode.json` data. The source packages are Fontsource 5.3.1; each family’s SIL Open Font License notice is included alongside the files. The CSS uses Latin and Vietnamese subsets and `font-display: swap`, preloads only the primary Latin faces, and keeps Noto Sans/system fallbacks. Be Vietnam Pro is published as static weights in the verified package, so only its regular and semibold weights are shipped.

## Applications and files

- `apexvoid-mark.svg`, `apexvoid-mark-dark.svg`, `apexvoid-mark-light.svg`, `apexvoid-mark-simple.svg`, `apexvoid-mark-monochrome.svg`
- `apexvoid-logo-horizontal-dark.svg`, `apexvoid-logo-horizontal-light.svg`, `apexvoid-logo-stacked.svg`, `apexvoid-wordmark.svg`
- `favicon.svg`, `apple-touch-icon.png`, and `og-image.png`
- `brand-presentation.svg` is the vector presentation sheet; `brand-presentation.png` is its review export.

The social artwork and the editorial Photobooth illustration are purpose-drawn SVGs. The latter represents printed photographs and is not a product screenshot. No trademark search or legal review is represented by these assets.
