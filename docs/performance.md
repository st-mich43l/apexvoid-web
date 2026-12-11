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
