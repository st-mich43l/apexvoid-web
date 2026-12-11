# Product media

Every product image is a screenshot of the real product, taken by `scripts/media/capture-product-media.mjs`. There are no mock-ups or illustrations standing in for an interface.

## Sources

Captured on 11 December 2026.

| Product    | Images                                                            | Where they come from                                              | Data shown                                                       |
| ---------- | ----------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| Fate       | `ziwei-chart`, `ziwei-mobile`, `bazi-chart`, `iching-guide`       | The public site, source `b51c9fd`                                 | Made-up birth details: "Lá số mẫu", 1 January 2000, hour Ngọ     |
| Trading    | `knowledge-base`, `lesson-chart`, `position-size`, `bot-overview` | The public site, source `8653f5b`                                 | Published teaching material and the calculator's example figures |
| Ledger     | `overview`, `overview-mobile`, `cash-flow`, `budget`, `loans`     | A local, disposable instance built from `origin/master` `67ca22b` | Invented transactions, accounts, budget, savings and loans       |
| Photobooth | `booth-welcome`, `guest-looks`, `enhancement-studio`              | Captures committed to `apexvoid-photobooth` `821c160`             | Simulated camera; drawn sample figures                           |
| Photobooth | `booth-frames`, `booth-result`, `studio-dashboard`                | The product website, `webpage` `879cc59`                          | Demo mode with a simulated camera and sample portraits           |

Fate, Trading and Ledger images were checked by eye for personal data before they were committed. Photobooth images contain no photographs of people: the portraits and figures are drawn sample content.

## Rules

- Never capture a real person's birth details. The Fate form arrives filled with a date; the script always overwrites it.
- Never sign in to the production Ledger, or capture any instance that holds real records. `scripts/media/ledger-demo.sh` builds a throwaway copy with an in-memory database and no credentials, bound to localhost.
- Never capture a trading account, bot configuration, private result or credential.
- Never capture a real guest's photograph.
- Everything under `public/` is published. Put nothing there for a product that is not public; a unit test fails on any file the registry does not use.

## Regenerating

```sh
scripts/media/ledger-demo.sh start     # needs ../apexvoid-ledger and Docker
node scripts/media/capture-product-media.mjs fate trading ledger photobooth
scripts/media/ledger-demo.sh stop
```

Start the Ledger demo afresh before capturing it, so that the seeded figures are not added twice. Photobooth captures read `../apexvoid-photobooth` (`PHOTOBOOTH_REPO`). Look at every image before committing it, update this table, and review the visual baselines.

## Files

`public/images/products/<product>/<name>-<width>.{avif,webp}`. Wide images are published at 640, 960 and 1440px, phone views at 390 and 780px. Nothing is upscaled. AVIF is quality 52 and WebP 76; the unit tests cap them at 60 and 90 KB a file, and no PNG or JPEG original is committed.

`ProductMedia.astro` writes the `picture` element with intrinsic dimensions, so a missing file leaves its space and alternative text. Images load lazily except the first one on a product or Products page. "Full size" is a plain link to the largest WebP; there is no script, carousel or overlay.
