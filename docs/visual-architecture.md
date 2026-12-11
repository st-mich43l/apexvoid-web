# Visual architecture: the procedural singularity

The homepage black hole is drawn at runtime by WebGL 2 fragment shaders. Light bends as around a non-rotating (Schwarzschild) black hole and the dark band comes from absorption in a disk volume; brightness, color and several shape corrections are art direction, calibrated against a reference render that is not kept in git.

## Files

| File                                       | Responsibility                                      |
| ------------------------------------------ | --------------------------------------------------- |
| `src/components/visuals/Singularity.astro` | Markup, CSS fallback, pause button                  |
| `src/lib/graphics/singularity/lensing.ts`  | Light paths, traced once into a lookup table        |
| `.../disk.ts`                              | Brightness and opacity by radius, color lookup      |
| `.../shader.ts`                            | Volume march, moving gas, bloom, tone mapping       |
| `.../noise.ts`                             | Seeded, tileable four-channel texture for the gas   |
| `.../renderer.ts`                          | WebGL passes and render targets                     |
| `.../geometry.ts`                          | Disk dimensions, tilt, viewport fit, star bulge     |
| `.../starfield.ts`                         | Hero-wide linked stars, lensing and cursor response |
| `.../palette.ts`                           | Color tokens, disk palettes, light-theme ink        |
| `.../config.ts`                            | Quality tiers and limits                            |
| `.../lifecycle.ts`                         | `<apex-singularity>`: observers, animation, cleanup |

## Composition

Screen lengths are multiples of the shadow radius R. Disk radii are in gravitational masses (M). The disk is seen 87° from its axis and rolled 14° to echo the brand mark.

### Passes

1. **Geometry** (once per canvas size and tier). The disk does not move, only its gas does, so the expensive march is cached. Each pixel follows its light path in the path's orbital plane (`lensing.ts`, 512 × 384 table) and collects emission and absorption front to back through the volume. The result is three RGBA16F textures: the light, opacity and the light-weighted position, height and radius of an inner and an outer layer. Sub-samples are added together, on a rotated grid aligned with the disk so the long band edges stay smooth.
2. **Smoothing** (once, after the march). Seen edge-on, a pixel of the outer disk covers a long stretch of it, so its position is averaged with its neighbors', and the spread of radius nearby is recorded to fade the flow where it would break into dashes. Doing this once rather than every frame roughly halved the cost of a frame on a software rasterizer.
3. **Gas** (every frame). Rebuilds radius and azimuth from the cache, moves the flow pattern, and colors the light by observed temperature.
4. **Bloom.** A dual-filter (Kawase) blur of five half-size levels, fed only by light above a soft threshold, so only the ring core blooms.
5. **Composite.** ACES film curve on luminance with highlights eased to cream, the dim gap around the shadow, a faint halo, the photon ring, triangular dither and the soft canvas border. The visible canvas stays 2D and receives this result.

### The disk

- Density is `exp(-z² / 2h²)` with a flaring scale height `h = 0.028 r`. The gas runs from 5M to 24M. The near side is thickened and made denser at its rim so that it hides what is behind it and ends in a clean edge; the dark band is that absorption, not a painted overlay.
- Brightness and vertical optical depth by radius are a table in `disk.ts`. It is opaque out to about 12M, which makes the ring, then a thin veil that only adds up when seen edge-on, which makes the band.
- Temperature is `r^-3/4`, shifted by `g = sqrt(1 - 3/r) / (1 + β sin θ sin i)`; brightness follows `g^2.2`. Only 14% of the orbital speed enters β, so the receding side stays visible.
- The photon ring is drawn analytically at the critical impact parameter, about a pixel and a half wide at any pixel ratio.
- The flow is two cross-faded layers of seeded noise in Keplerian orbit, warped into eddies and stretched along the orbit. The finest strands fade where they would be narrower than a pixel.
- The band's tails fade out between 3.6 R and 4.4 R, short of the canvas edge.

### Art direction

These are corrections toward the reference, not physics: the inner edge at 5M rather than the innermost stable orbit at 6M (so the ring starts at 1.17 R); the thin scale height; the weakened Doppler shift; the radial brightness table; nothing drawn inside 1.17 R above the band; the far side's veil fading over the hole; the far outer disk dropped from the second image; the tints, strands and dimming that depend on screen position; and the analytic gradient in the gap.

### Palettes

`palette.reference` (default) holds the reference's colors, `palette.brand` the brand's, at the same positions. Switch with `ACTIVE_PALETTE` in `palette.ts`. Palettes carry hue only; brightness comes from the disk.

The light theme draws the same geometry as violet ink on white, alpha-composited and without bloom. Thin veils take no ink, and the ink thins out along the tails. Background stars bulge smoothly outward around the hole; a true point-lens made central stars whip around the ring.

## Star field

A second canvas covers the whole hero behind the content (`data-sky-scene`, `data-sky`). It shares the element's animation frame, observers and pause control.

- Stars within about 112px link into constellations. Smaller distant dust never links.
- Stars are dimmed over the text column (`data-sky-quiet`) to protect contrast, and fade at the borders.
- A mouse or pen draws links to nearby stars. The cursor never moves the stars or the black hole; the owner rejected parallax. Touch is ignored.
- Linked stars scale with area from 260 (high), 170 (balanced) or 80 (low) at 1440 x 800, with five distant stars each. Positions and speeds are fractions of the sky, so resizing never relocates them.

## Quality tiers

| Tier     | Chosen when                                              | March steps | Sub-samples | Cache resolution | Backing ratio cap | Frame rate |
| -------- | -------------------------------------------------------- | ----------- | ----------- | ---------------- | ----------------- | ---------- |
| high     | otherwise                                                | 192         | 4           | full             | 2                 | 60         |
| balanced | window under 520px, coarse pointer or up to 4 CPU cores  | 128         | 2           | full             | 1.5               | 30         |
| low      | data saver, up to 2 cores or up to 2 GB of device memory | 80          | 1           | 0.75             | 1                 | 30         |

The knobs are `march`, `samples` and `volumeScale` in `config.ts`.

Measured on an NVIDIA RTX 3050 (headless Chrome, GPU readback after each draw):

| Tier     | Canvas      | Frame, median | Geometry pass, once |
| -------- | ----------- | ------------- | ------------------- |
| high     | 1862 × 1396 | 1.9 ms        | about 54 ms         |
| balanced | 1398 × 1049 | 1.4 ms        | about 29 ms         |
| low      | 932 × 699   | 0.9 ms        | about 13 ms         |

The geometry pass repeats when the canvas size or tier changes, not on a theme change. At 2.6 megapixels its cache takes about 94 MB of GPU memory. A software rasterizer takes over a second for it.

Setup runs in separate tasks: context, noise, light paths, then shader compile and link (in the background where `KHR_parallel_shader_compile` exists), with a 250 ms pause before the new context is first queried. The first frame and every animated one are copied to the visible canvas only once a fence shows the GPU has finished them, so the main thread does not wait on it. Changes that must not lag (theme, size, a still frame) draw and copy at once. A resize re-marches the geometry only after it has held for 120 ms.

The backing store is also capped at 2.6 megapixels. When 90 frames average more than 1.15 times the frame budget, the rate drops (60, then 30, then 20) and stays there. Stars never change while visible.

## Lifecycle and accessibility

- `data-state` is `running`, `paused` (offscreen or hidden tab; resumes by itself) or `static` (reduced motion or the pause button). Only `running` requests animation frames.
- The canvas is `aria-hidden`, takes no pointer events and never holds focus. The pause button is outside the hidden subtree, and its choice is stored in `apexvoid-motion`.
- Without JavaScript, a 2D context, WebGL 2 or `EXT_color_buffer_float`, or if a shader does not link, the CSS composition stays in place (and the star field is not drawn). Nothing is retried.
- A lost context shows the CSS composition and stops the loop. A restored one is rebuilt and redrawn; a visitor's pause still holds.
- Removing the element stops the loop, disconnects the observers and releases the context.

## Testing hook

Dispatch `singularity:seek` with `{ time, tier }` on the element to freeze a reproducible frame with the cursor effect at rest. `element.stats()` reports state, frame count, tier, star count and size. Noise and stars are seeded, so on one machine a frame depends only on time, tier, theme and canvas size. Pixel baselines are not committed because rasterization differs between machines.
