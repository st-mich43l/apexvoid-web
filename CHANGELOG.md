# Changelog

## 1.17.1

### Security

- The website's server is nginx 1.31.11 or newer. The base image shipped 1.31.7,
  which nginx.org lists as vulnerable, and upgrading Alpine packages did not move
  it. The image scan did not report it. The unused nginx modules are removed.

## 1.17.0

### Added

- An architecture diagram of the founder portfolio, mich43l.pro: how its content is built, checked, released and served from AWS, and how an approved copy reaches the founder page here. The founder page links to it.

### Changed

- The architecture page's document budget is 28,000 bytes, for four diagrams instead of three.

### Security

- `domutils` is held at a patched version. Its advisories stopped the 1.16.0 release at the dependency audit.

## 1.16.0

Product screenshots, facts and architecture refreshed against the current sources.

### Changed

- All Fate screenshots show its new interface, taken from the revision that is live, with made-up birth details.
- Fate is named ApexVoid Occult, as on its own site. Its page now says that AI interpretation covers Nam Phái charts only and sends the chart and question to Google Gemini.
- The Fate diagram describes what is stored: a keyed identifier and the kind of event, never the user's own words. It also explains questions about other years.
- Architecture sources pin the latest Fate, Trading Bot, Ansible and website revisions. The Trading Bot diagrams were checked and needed no change; Trading, Ledger, Photobooth, routing, action library and portfolio had not moved.
- The media script follows Fate's new screens and accepts `FATE_URL` and `CHROME_PATH`.

## 1.15.0

AVW-FINAL maintenance preparation. This version is not released; the PR remains
blocked until canonical AVDS provenance is verified.

### Improved

- Architecture source references now pin the latest reviewed website, Trading, Trading Bot and Fate revisions.
- A local AVDS synchronization command now requires explicit version, source commit and manifest checksum pins, verifies the manifest and asset contents, and copies artifacts without normalization.
- Artifact checks verify imported token checksums and that the AVDS mark preserves the approved Web geometry.
- Product and maintenance documentation now records current repository revisions, deployment verification and known limitations.

### Fixed

- The vendored token manifest now matches the imported generated CSS after PR #28.

### Known limitations

- The independent AVDS repository and published v0.1.0 release could not be verified with connected GitHub access. The reported 404 does not distinguish a missing repository from private or unauthorized access.
- The bilingual design-system showcase is not published because the canonical release is unverified.
- Local browser screenshot capture is blocked by the environment's Chromium sandbox restrictions; production visual baselines were not recaptured.

## 1.14.0

AVW: architecture and engineering showcase.

### Added

- An architecture page at `/architecture/` and `/vi/architecture/`, and nine diagrams: ecosystem, infrastructure, delivery, Trading Bot, opportunity lifecycle, Ledger, bank synchronisation, Fate and Photobooth.
- The product diagrams on their product pages, and a short introduction on the homepage.
- Native SVG with a separate wide and narrow layout for every diagram, a numbered text alternative, component responsibilities and links to the source at the commit that was read ([sources](docs/architecture-sources.md)).
- Optional highlighting and an expanded view; the drawings and their text work without JavaScript.
- Architecture in the header and footer.
- The Hack The Box profile on the contact page and in the footer.

### Changed

- Between 761 and 820 px the header leaves out "Home" (the logo still leads there) and uses the smaller logo, and the phone footer lays its links in rows, to fit the sixth destination.
- Release verification, artifact, privacy and budget checks cover the new routes and drawings.

## 1.13.0

AVP-4: native founder portfolio.

### Added

- A founder page at `/portfolio/` and `/vi/portfolio/`: introduction and portrait, four engineering figures, four selected projects, capabilities, the public products and links to the full portfolio on mich43l.pro.
- A reviewed snapshot of the portfolio's public profile (schema 2.0.0) with its source commit and checksum, a strict schema that fails the build on anything unexpected, and `pnpm sync:portfolio`.
- Portfolio in the header and footer, and a link to the founder page from the homepage and About.
- ProfilePage, Person and breadcrumb structured data for the new page.

### Changed

- The header is set tighter between 761 and 900 px, and the phone footer has less padding, to fit the fifth destination.
- Release verification and artifact checks include the new routes; artifact checks also refuse résumé details, telephone numbers and unlisted email addresses.
- All screenshot baselines were retaken: a new menu item falls under the comparison's pixel tolerance, so old ones still passed.

## 1.12.0

AVW-2: premium product experience and ecosystem showcase.

### Added

- Screenshots of all four products, taken with made-up, published, invented or simulated data, in AVIF and WebP at several widths.
- A homepage showcase and a Products page overview that say what each product is and how it is reached.
- Product pages with capabilities, a workflow beside the screens it describes, more views, getting started, a closing action and breadcrumbs.
- An access classification per product (browser, knowledge base, invited account, download), separate from lifecycle status.

### Changed

- The drawn product artwork is replaced by screenshots.
- Product actions go to the Knowledge Base for Trading and to the download page for Photobooth.
- The homepage image budget rises from 36 KB to 100 KB and the total from 120 KB to 180 KB; see docs/performance.md.

### Fixed

- Styles for the header menu applied to every `nav` element, which would have hidden new page navigation on phones.

## 1.11.0

AVW-1: production quality and experience hardening.

### Added

- `/version.json` with the name, version, commit and build time.
- Release verification by version, commit and running image digest, a health comparison for the other products, and a rollback rehearsal.
- Tests for context loss, WebGL failure, pause and lifecycle, themes before first paint, WCAG 2.2 AA on every page, Firefox and WebKit, screenshot baselines, the container under its real headers, and homepage size budgets.

### Fixed

- Paths without a trailing slash, such as `/products`, redirected to an unreachable `http://apexvoid.net:8080` address.
- A lost WebGL context left the hero blank.
- The open mobile menu covered whatever had keyboard focus behind it.
- The skip link did not move focus, and some header targets were under 24px.
- A directory without a page answered 403 instead of 404.

### Improved

- Pages, scripts and styles are compressed; the homepage transfers about 40% less.
- HTML is revalidated on each visit, so a release shows at once.
- The black hole is set up and drawn without long waits on the main thread, and appears slightly later.
- Another product being down no longer blocks a website release.

## 1.10.0

- Rebuild the black hole after a reference render: a thick ring around a round shadow, a thin photon ring in the dim gap, and a dark, nearly edge-on band of gas crossing in front.
- Replace the flat disk crossings with a march through a disk volume, so the band's darkness comes from absorption. The march is cached; each frame only shades the moving gas.
- Use the reference's cream, peach and slate colors by default, with the brand violet one switch away. The light theme draws the same shapes in violet ink.
- Browsers without `EXT_color_buffer_float` now show the CSS composition instead of a reduced render.

## 1.9.0

- Render the black hole in high dynamic range: a floating-point scene, a wide soft bloom from a proper blur chain, film-style tone mapping and dithering, so the glow is smooth and the dark gradients no longer band.
- Shade the gas by temperature and by its motion: hot lavender-white at the inner edge cooling to deep violet, with the approaching side hotter and brighter than the receding one.
- Richer, turbulent gas: warped strands at several scales with clumps, instead of smooth ribbons.
- Trace the true lensed images of the disk, which hug the shadow and close the photon ring.

## 1.8.1

- Restyle the black hole after the owner's reference, in the brand's lavender and violet and on the original tilt: dusty glittering tails, a halo of fine rings above and below a thin photon ring, and a bright band crossing the shadow.
- Replace the warped, uneven look of 1.8.0 with calm concentric gas.

## 1.8.0

- Redraw the homepage black hole with a WebGL 2 shader: physically traced light bending, turbulent orbiting gas, a sharp photon ring and a soft glow, at up to twice the pixel density.
- Without WebGL 2 the homepage shows the CSS composition.

## 1.7.0

- Redesign the footer: brand, Explore, Products and a new Connect column, with a gradient top edge.
- Publish the first contact channels: admin@apexvoid.net, GitHub, LinkedIn, Telegram and the trading Telegram channel, in the footer and as cards on the contact page.
- Remove the unused conditional GitHub link from the header navigation.

## 1.6.0

- List all four products: ApexVoid Fate, Trading, Ledger and Photobooth, each with localized homepage, Products page and detail presentations from one typed registry.
- Replace the single product row with a two-column showcase (stacked on phones). Fate, Trading and Ledger get original SVG artwork; Photobooth shows simulated-camera screenshots, including frame selection.
- Rebuild the Products page as an ecosystem overview with access, platform and language facts, and rebuild the detail pages with related products.
- Add a Products menu to the header, list the four products in the mobile menu, and list them in the footer.
- Give each product page its own title, description and structured data (software or website, plus breadcrumbs).
- Fix screen-reader-only text that was visible, including a duplicated heading on the About page, and a Vietnamese headline that split a compound word.
- Check the new routes and the Fate site in the release smoke test.

## 1.5.2

- Keep the background still under the mouse: remove the depth shift of the stars and black hole and the pull toward the cursor. The cursor now only draws links to nearby stars.

## 1.5.1

- Steady the motion: draw stars and black hole together at up to 60fps, stop stars jumping when the window resizes, fade links smoothly and limit how fast stars move near the black hole.
- A slow device now only lowers its frame rate; the scene is no longer rebuilt while visible.
- Roughly double the linked stars and add many more distant ones.
- Move the pause button to the right edge of the hero.

## 1.5.0

- Enlarge the black hole: the desktop artwork column now reaches into the right gutter and runs edge to edge on phones. The desktop headline is slightly smaller so it keeps two lines.
- Add a hero-wide star field with linked constellations, distant dust and lensing around the black hole.
- Stars link to and drift toward the mouse cursor, and both layers shift slightly for depth. Touch input, the pause button and reduced motion leave the scene still.

## 1.4.0

- Replace the static black hole artwork with a procedural Canvas 2D singularity: lensed accretion disk, event horizon, photon ring and lensed background stars, with separate dark and light palettes.
- Add adaptive quality tiers, offscreen and hidden-tab suspension, a pause control, reduced-motion support and a CSS-only fallback.
- Fix the duplicate header and footer logo. A scoped CSS specificity conflict showed both theme images in dark mode; each lockup now renders one inline SVG with theme-colored gradient stops.
- Compact the mobile footer, remove the visible version number, and keep the header navigation reachable without JavaScript.
- Add browser tests for exact logo counts, canvas containment, animation lifecycle and element geometry in both languages and themes.
- Remove the superseded review pages and screenshots of releases 1.1.0 to 1.3.0.

## 1.3.2

- Replace the overlapping, absolutely positioned homepage hero with a responsive two-column layout and stacked mobile composition.
- Remove rectangular gradient overlays and feather artwork edges with a mask; eliminate decorative scroll labels and fixed hero heights.
- Add geometry regression tests for text and artwork separation across both languages, themes and viewport sizes.

## 1.3.1

- Restore the owner-supplied black hole silhouette, traced from the reference, with theme-specific purple gradients in the header and footer.
- Restore the browser favicon and test visible brand marks across public routes and themes.

## 1.3.0

- Refine typography weights and scale, neutral theme surfaces, spacing, buttons, manifesto and closing call to action.
- Compact the footer and use the correct Geist Sans `ApexVoid` wordmark in page chrome.
- Remove the rejected symbol from active header/footer and browser icon references pending the authoritative black-hole reference needed for an accurate trace.

## 1.2.0

- Rebuild the website around a cinematic Singularity direction with original transparent black-hole artwork.
- Replace the thin-line logo with a bold provisional mark and retain three distinct concepts for owner review.
- Reconstruct responsive typography with locally hosted OFL Geist Sans and technical-only Geist Mono.
- Replace Photobooth illustration with verified application screenshots and explicit demo-mode captions.
- Redesign responsive hero composition, navigation, buttons and theme surfaces; expand brand and visual review documentation.

## 1.1.0

- Introduce the proposed Singularity vector identity and documented brand system.
- Redesign every public page with responsive Cosmic Void and Cosmic Dawn themes.
- Add persistent light, dark and system theme selection with pre-paint initialization.
- Replace the simulated product interface image with an original editorial illustration.
- Add branded social and Apple touch icons and refine navigation, typography and motion.
- Bundle licensed, subsetted local WOFF2 families with Vietnamese glyph coverage.

## 1.0.0

- Add English and Vietnamese routes, localized metadata and language switching.
- Introduce verified ApexVoid Photobooth product pages and a curated update registry.
- Strengthen static generation, privacy filtering, container and accessibility validation.

## 0.1.0

- Establish the ApexVoid static website, product directory, about and contact pages.
- Add responsive navigation, accessibility foundations, metadata, tests, CI and container configuration.
