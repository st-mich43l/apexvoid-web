# Product ecosystem

`src/data/products.ts` is the single source of truth. The homepage showcase, Products page, detail routes, header menu, footer, related links and structured data all read it, and only entries with `visibility: 'public'` are rendered.

## What the site says, and where it comes from

Verified on 10 December 2026 against each repository and its public site. Recheck a row when the product changes.

| Product    | Site name           | Access                       | Language   | Source                                  |
| ---------- | ------------------- | ---------------------------- | ---------- | --------------------------------------- |
| Fate       | Void Occult         | Open in the browser          | Vietnamese | `apexvoid-occult`                       |
| Trading    | ApexVoid Trading    | Open in the browser          | EN and VI  | `apexvoid-trading`                      |
| Ledger     | ApexVoid Ledger     | Accounts created by an admin | English    | `apexvoid-ledger`                       |
| Photobooth | ApexVoid Photobooth | Download, Windows 10/11 x64  | EN and VI  | `apexvoid-photobooth`, `webpage` branch |

Public URLs match the routes in `apexvoid-routing`.

Deliberately left out:

- Version numbers and release dates. Photobooth releases often, so the site links to its download page.
- Lesson counts and strategy details for Trading, and anything about which strategies trade live.
- Fate's research or experimental scoring modules.
- Screenshots of Fate, Trading and Ledger. Fate's chart form is pre-filled with a birth date, and Ledger shows only a sign-in screen without an account.

## Rules for copy and artwork

- Keep each limit next to the claim it qualifies: `access`, `languages` and `note`.
- Never imply that readings predict anything, that trading earns a return, or that Ledger is open to register.
- Every artwork has a caption saying what it is.
- Use synthetic data for charts. Never capture a signed-in screen.

## Adding or changing a product

1. Add an entry with both languages; the unit tests require matching feature counts and three highlights.
2. Pick a `theme` (accent tokens in `src/styles/products.css`) and an `art` (component in `src/components/products/ProductArt.astro`). A new accent needs its three hues and a contrast check in both themes.
3. Update the expected slugs in `tests/unit/products.test.ts`, `tests/check-artifacts.mjs`, `scripts/test-container.sh` and the smoke paths in `.github/workflows/release.yml`.

The two-column showcase and the three-item related list are designed around four products.

## Accent tokens

Each accent defines `--p-primary`, `--p-light` and `--p-ink`. Components use the derived `--p-text`, `--p-art`, `--p-surface`, `--p-border`, `--p-glow`, `--p-button`, `--p-on-button` and `--p-button-hover`, which are set separately for the dark and light themes.
