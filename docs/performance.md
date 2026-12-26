# Performance

## Method

`node scripts/measure-performance.mjs <url> [out.json]` records transfer sizes,
long tasks, time until the black hole is drawn, canvas pixels and frame rate for
desktop (1440 × 900) and mobile (390 × 844 at 3×, CPU slowed 4×). With
`LIGHTHOUSE=<binary>` it adds Lighthouse runs. `GPU=1` renders on the host GPU;
without it Chromium uses the SwiftShader software rasterizer, as hosted test
services do.

These are laboratory numbers and are not a CI gate. The gate is
`pnpm test:budgets`, which measures bytes.

## Current production CI budget snapshot

The verified 1.14.0 production release at commit `a2611d3` passed the byte
budgets in Actions run 28 on 17 December 2026. Gzip stylesheet sizes were
7,385 bytes for the homepage, 8,990 bytes for the founder portfolio and 9,565
bytes for the architecture page. The portfolio is 10 bytes below its 9,000-byte
limit. The full budget output is in the CI job log. That workflow does not
measure Lighthouse, LCP, CLS, TBT or animation frame rate; use the local
measurement script on a named device before reporting those values.

## 1.17.0 architecture page

26 December 2026. The founder portfolio diagram makes four drawings on
`/architecture/` instead of three, as inline SVG and text at two widths each.
As `pnpm test:budgets` measures it, the document is 24,383 bytes in English and
25,993 in Vietnamese, so its budget went from 24,000 to 28,000. Stylesheets,
scripts, fonts and requests are unchanged, and `/portfolio/` only gains a link.

## 1.14.0 against 1.13.0

16 December 2026, AVW (architecture diagrams). Production builds, gzip level 9,
bytes.

| Page                    | HTML: 1.13.0 → 1.14.0 | Stylesheets: 1.13.0 → 1.14.0 |
| ----------------------- | --------------------: | ---------------------------: |
| `/`                     |         7,806 → 8,064 |                6,996 → 7,122 |
| `/architecture/`        |            new 19,988 |                    new 9,306 |
| `/products/trading/`    |        6,609 → 17,853 |                6,996 → 9,306 |
| `/products/fate/`       |        6,680 → 14,149 |                6,996 → 9,306 |
| `/products/ledger/`     |        6,690 → 15,442 |                6,996 → 9,306 |
| `/products/photobooth/` |        6,874 → 14,159 |                6,996 → 9,306 |

The diagrams are inline SVG, both layouts in the document, so they cost HTML
rather than requests. No script file, font or image is added; the diagram
controls are a small inline script, and homepage JavaScript is unchanged.
`/architecture/` in both languages was held to 24,000 bytes of document (28,000
since 1.17.0) and 10,000 of stylesheets; the other homepage budgets apply to it unchanged.

## 1.12.0 against 1.11.0

11 December 2026, AVW-2 (screenshots of all four products). Same method and
host as below; both production images on localhost, Lighthouse runs of the two
versions alternated. The host was busy (load about 7 on 16 threads).

| Lighthouse median, software rendering | LCP 1.11.0 | LCP 1.12.0 | TBT 1.11.0 | TBT 1.12.0 | Score 1.11.0 | Score 1.12.0 |
| ------------------------------------- | ---------: | ---------: | ---------: | ---------: | -----------: | -----------: |
| `/` mobile (7 runs)                   |     0.90 s |     0.88 s |      38 ms |      50 ms |          100 |          100 |
| `/` desktop (7)                       |     0.26 s |     0.29 s |       0 ms |       0 ms |          100 |          100 |
| `/products/` mobile (5)               |     0.75 s |     0.75 s |     130 ms |     125 ms |           99 |           99 |
| `/products/` desktop (5)              |     0.24 s |     0.32 s |       0 ms |       0 ms |          100 |          100 |
| `/products/fate/` mobile (5)          |     0.75 s |     0.75 s |     104 ms |     144 ms |           99 |           99 |
| `/products/fate/` desktop (5)         |     0.24 s |     0.40 s |       0 ms |       0 ms |          100 |          100 |
| `/products/ledger/` mobile (5)        |     0.75 s |     0.75 s |      87 ms |     106 ms |          100 |           99 |
| `/products/ledger/` desktop (5)       |     0.23 s |     0.34 s |       0 ms |       0 ms |          100 |          100 |

| Lighthouse median, host GPU (7 runs) | LCP 1.11.0 | LCP 1.12.0 | TBT 1.11.0 | TBT 1.12.0 | Score 1.11.0 | Score 1.12.0 |
| ------------------------------------ | ---------: | ---------: | ---------: | ---------: | -----------: | -----------: |
| `/` mobile                           |     0.75 s |     0.75 s |    1414 ms |    1290 ms |           74 |           75 |
| `/` desktop                          |     0.65 s |     0.65 s |      56 ms |       9 ms |           99 |           99 |

Accessibility, best practices and SEO were 100 and CLS 0.000 in every median.
The mobile homepage on the host GPU still misses the score and blocking-time
targets, as it did in 1.11.0 (see below); this release does not change the
renderer. On product pages the screenshot is now the largest paint, which is
why desktop LCP is later; it stays far inside 2.5 s.

Bytes transferred (KB, dark theme, empty cache). "On load" is up to network
idle; "Scrolled" is after reaching the end of the page.

| Page                    | Desktop 1440 on load: 1.11.0 → 1.12.0 | of which images | Mobile 390 at 3×: 1.11.0 → 1.12.0 | of which images | 1.12.0 images after scrolling, desktop / mobile |
| ----------------------- | ------------------------------------: | --------------: | --------------------------------: | --------------: | ----------------------------------------------: |
| `/`                     |                             121 → 140 |         29 → 52 |                         121 → 233 |        29 → 145 |                                        52 / 145 |
| `/products/`            |                              77 → 133 |         29 → 87 |                          77 → 171 |        29 → 125 |                                        87 / 145 |
| `/products/fate/`       |                              54 → 209 |         0 → 131 |                          54 → 229 |         0 → 152 |                                       131 / 152 |
| `/products/trading/`    |                              45 → 136 |          0 → 68 |                          45 → 185 |         0 → 117 |                                        85 / 117 |
| `/products/ledger/`     |                              45 → 146 |          0 → 78 |                          45 → 205 |         0 → 136 |                                       122 / 159 |
| `/products/photobooth/` |                             200 → 137 |        155 → 68 |                         200 → 204 |       155 → 135 |                                        92 / 169 |

JavaScript on the homepage is unchanged at 18.7 KB; stylesheets went from 7.2
to 7.6 KB. A phone at three times density picks the 1440px file for a full-width
screenshot, and Chromium fetches the homepage's four lazy images during load.

### Budgets

The homepage image budget went from 36 KB to 100 KB and the total from 120 KB to
180 KB. 1.12.0 shows four product screenshots where 1.11.0 had one image: at the
960px AVIF width the check counts, they are 84.7 KB, and the page totals
146.7 KB (English) and 155.2 KB (Vietnamese). Each file is already AVIF at
quality 52, and a unit test caps it at 60 KB.

The founder page (`/portfolio/`, both languages) is held to the same budgets except
stylesheets, which are 9 KB: the shared sheet plus about 1.6 KB of its own, on a
page with no script, artwork or galaxy.

## 1.11.0 against 1.10.0

11 December 2026. Both production images served on localhost; Chromium 159,
Lighthouse 13.8.0 with its default simulated throttling; WSL 2 on a 16-thread
Ryzen with a Radeon 780M (through the D3D12 translation layer). The host was
running other work, so runs of the two images were alternated and the median of
seven is given. Dark theme, animation running.

| Homepage, median            | Software 1.10.0 | Software 1.11.0 | GPU 1.10.0 | GPU 1.11.0 |
| --------------------------- | --------------: | --------------: | ---------: | ---------: |
| Mobile performance          |              93 |              94 |         76 |         75 |
| Mobile LCP                  |          1.05 s |          0.75 s |     1.05 s |     0.75 s |
| Mobile total blocking time  |          328 ms |          294 ms |    1258 ms |    1392 ms |
| Desktop performance         |             100 |             100 |         99 |        100 |
| Desktop LCP                 |          0.54 s |          0.26 s |     0.77 s |     0.53 s |
| Desktop total blocking time |            8 ms |            0 ms |      15 ms |      81 ms |

Accessibility, best practices and SEO were 100 and CLS 0.000 in every run.

Observed in the page (median of three, unthrottled unless noted):

| Measurement                           |         1.10.0 |         1.11.0 |
| ------------------------------------- | -------------: | -------------: |
| Transferred, homepage                 |         207 KB |         121 KB |
| of which script / style / document    |   47 / 27 / 49 |    19 / 7 / 12 |
| Longest task, desktop GPU             |         350 ms |         196 ms |
| Longest task, mobile GPU, CPU 4× slow |         451 ms |         201 ms |
| Blocking, desktop software            |        4808 ms |         104 ms |
| Blocking, mobile software             |        3681 ms |         232 ms |
| Black hole drawn, desktop / mobile    | 0.41 s, 0.58 s | 0.72 s, 1.00 s |
| Frame rate, desktop / mobile GPU      |         60, 30 |         60, 30 |
| Frame rate, desktop / mobile software |         13, 15 |         12, 15 |

## Where targets are missed

Mobile Lighthouse performance ≥ 95 and total blocking time ≤ 200 ms are not
reliably met: software runs ranged from 90 to 100 for 1.11.0, and GPU runs sit
near 75.

What is left is mostly creating the WebGL context, which is synchronous on the
main thread (about 150 ms here, more with a cold GPU process), plus the page's
first layout. Moving the renderer into a worker with an `OffscreenCanvas` would
remove the context wait from the main thread. It is a larger change, needs the
current path kept for browsers without it, and was not made in 1.11.0. The GPU
numbers include the WSL translation layer and should be repeated on a physical
phone before deciding.

## Trade-off made

The black hole appears about 0.3 to 0.4 s later than in 1.10.0, with the CSS
composition showing until then. A new context is given 250 ms to finish setting
up before it is first queried, and the frame is copied only when the GPU has
finished it. Without the pause the first query held the main thread for about
120 ms.

Contention makes the gap larger. With the software renderer and several pages
loading at once on the same machine, the median time to the first frame was
0.98 s against 1.42 s for one page, 2.9 s against 3.1 s for four, and 4.2 s
against 5.7 s for eight (1.10.0 against 1.11.0). The test helper that waits for
the first frame therefore allows 20 s.

Waiting for the GPU without blocking also costs frames where the CPU is the GPU
and is starved. With two software-rendered pages pinned to the same cores,
1.10.0 and 1.11.0 drew about 9.3 and 7.9 frames a second on four cores, and 5.8
and 4.5 on two. Hardware rendering holds 60 and 30 as before.

## Tried and rejected

- Starting the renderer only after first paint: no earlier first paint here,
  and a lower Lighthouse score in both modes.
- Lowering the resolution while running on a slow device: the owner's rule is
  that the scene never changes mid-view, and the target rates held on an
  integrated GPU. A slow device still only lowers its frame rate.

## Earlier record

On 9 December 2026 a single Lighthouse 13.7.0 mobile run of the 1.x build of
that day scored 100/100/100/100. It predates the WebGL renderer and is not a
baseline for anything above.
