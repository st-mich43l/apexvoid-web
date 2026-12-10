# Visual QA

`after/1.5.2/` holds captures from a local production build, refreshed with `pnpm test:visual`:

- `home-*` and `home-vi-*`: desktop (1440 × 900) and mobile (390 × 844) in both themes.
- `header-*` and `footer-*`: brand lockups and mobile composition.
- `galaxy-<theme>-t<seconds>.png`: the same seeded scene at 0, 12 and 40 seconds.
- `galaxy-motion.webm`: a recording of the animation with the cursor moving through the scene.
- `performance.json`: frame cost, frame rate and main-thread load.

## Performance record

The figures come from headless Chromium with software rasterization on WSL2. No physical GPU or phone was measured, so treat them as a conservative comparison rather than field data. In that environment the animation held 30 fps on the desktop profiles and on a 390px profile with 4× CPU throttling, and used no main-thread time once scrolled offscreen. See `performance.json` for the exact values.

## Validation

Browser tests assert exact logo counts and unique gradient IDs on every public page, lockup and hero geometry at ten widths from 320 to 1920px in both languages and themes, canvas containment with a transparent border, and the animation lifecycle. Representative pages are also checked with axe.
