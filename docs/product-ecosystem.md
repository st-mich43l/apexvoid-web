# Product ecosystem

`src/data/products.ts` is the single source of truth. The homepage showcase, Products page, detail routes, header menu, footer, related links and structured data all read it, and only entries with `visibility: 'public'` are rendered.

## What the site says, and where it comes from

Source revisions refreshed on 26 December 2026. The latest ApexVoid Web production release also recorded HTTP 200 health for all four product roots. Product subroutes below are documented from source; they could not be reached from this workspace because DNS resolution for the product hosts is unavailable.

| Product    | Source repository and revision                       | Destinations                                                       |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Fate       | `apexvoid-occult` `c1f68b7`                          | `fate.apexvoid.net`                                                |
| Trading    | `apexvoid-trading` `6fb0933`                         | `trading.apexvoid.net`, `/knowledge-base`, `/trading-bot`          |
| Ledger     | `apexvoid-ledger` `67ca22b`                          | `ledger.apexvoid.net`                                              |
| Photobooth | `apexvoid-photobooth` `821c160`, `webpage` `879cc59` | `photobooth.apexvoid.net`, `/download/`, `/vi/download/`, `/docs/` |

Public URLs match the routes in `apexvoid-routing` `92a50af`.

| Product    | Access kind | What that means                 | Platforms         | Interface languages |
| ---------- | ----------- | ------------------------------- | ----------------- | ------------------- |
| Fate       | `web`       | Used in the browser, no account | Web               | Vietnamese          |
| Trading    | `knowledge` | Public knowledge site           | Web               | English, Vietnamese |
| Ledger     | `account`   | Accounts created by an admin    | Web               | English             |
| Photobooth | `download`  | Desktop application to download | Windows 10/11 x64 | English, Vietnamese |

Capabilities listed on the site:

- **Fate** (live under the name ApexVoid Occult): Zi Wei Dou Shu charts, BaZi Four Pillars, I Ching and Liu Yao reading guides, copy and export for both charts, AI-assisted interpretation of Nam Phái Zi Wei charts.
- **Trading**: bilingual knowledge base, market structure and price action, strategy and risk lessons, interactive tools, an eight-tool trading toolkit, a public introduction to the Trading Bot.
- **Ledger**: income and expenses, monthly budgets, cash flow, net worth, saving pot, loans, optional SePay bank activity.
- **Photobooth**: Canon and webcam capture, guest sessions, frames, colour styles, local media library, printing and export.

## Access is not lifecycle

`access` says how a visitor gets in. `status` (`ProductStatus`) is reserved for lifecycle and is not shown today. An available product can still be invitation only. Do not label products "Live", "Available", "Free" or "Enterprise"; the unit tests reject those words in access labels.

## Deliberately left out

- Version numbers and release dates. Photobooth releases often, so the site links to its download page. Executables and release archives stay on that site.
- Lesson counts and strategy details for Trading, anything about which strategies trade live, and any account or performance figure.
- Fate's research or experimental scoring modules, including the yearly score panel under the chart.
- Real data of any kind. See [`product-media.md`](product-media.md).

## Rules for copy

- Keep each limit next to the claim it qualifies: `access`, `languages` and `note`.
- Never imply that readings predict anything, that trading earns a return, or that Ledger is open to register.
- Write Vietnamese as Vietnamese, not as a word-for-word translation.
- Every screenshot has alternative text and a caption saying what is shown and where its data comes from, in both languages.

## Adding or changing a product

1. Add an entry with both languages: content, `access`, `platforms`, `cover`, `workflow` and `gallery`. The unit tests require matching feature and step counts and three highlights.
2. Add its screenshots as described in [`product-media.md`](product-media.md).
3. Pick a `theme` (accent tokens in `src/styles/products.css`). A new accent needs its four hues, a stage pattern and a contrast check in both themes.
4. Update the expectations in `tests/unit/products.test.ts`, `tests/check-artifacts.mjs`, `tests/e2e/`, `scripts/test-container.sh` and the smoke paths in `.github/workflows/release.yml`.

The two-column showcase, the four-column overview and the three-item related list are designed around four products.

## Accent tokens

Each accent defines `--p-primary`, `--p-light`, `--p-ink`, `--p-deep` and a stage pattern. Components use the derived `--p-text`, `--p-art`, `--p-surface`, `--p-border`, `--p-glow`, `--p-button`, `--p-on-button` and `--p-button-hover`, which are set separately for the dark and light themes. Accents never recolor screenshots, the logo or the global navigation, and no state is shown by colour alone.
