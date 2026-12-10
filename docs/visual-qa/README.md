# Visual QA

`after/1.6.0/` holds captures from a local production build, refreshed with `pnpm test:visual`. Files are named `<subject>-<size>-<theme>.jpg`; a `-vi` subject is the Vietnamese page.

| Size    | Viewport    |
| ------- | ----------- |
| desktop | 1920 × 1080 |
| laptop  | 1440 × 900  |
| tablet  | 768 × 1024  |
| mobile  | 390 × 844   |
| small   | 320 × 693   |

Subjects: `home` and `ecosystem` (homepage), `products`, `fate`, `trading`, `ledger`, `photobooth` (detail pages), `menu` (open product navigation) and `footer`.

## Performance record

`after/1.6.0/performance.json` compares this release with 1.5.2 on an emulated phone with a 4× slower CPU. The homepage grew by about 19 KB uncompressed and first paint by about 30 ms; layout shift stayed at zero, and blocking time and hero CPU use were unchanged. The figures come from headless Chromium with software rasterization on WSL2, over localhost with no network throttle. No physical phone or GPU was measured, so treat them as a comparison, not field data.

## Validation

Browser tests assert the four products on the homepage, Products page and footer, every localized detail route and official link, the header menu with pointer, keyboard, touch and without JavaScript, and element geometry at twelve widths from 320 to 2560px in both themes. Logo counts, hero geometry and the galaxy lifecycle keep their earlier tests, and representative pages are checked with axe.
