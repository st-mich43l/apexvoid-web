# Visual architecture: the procedural singularity

The homepage black hole is drawn at runtime by a WebGL 2 fragment shader. The light bending follows a non-rotating (Schwarzschild) black hole; the gas, colors and brightness are artistic.

## Files

| File                                       | Responsibility                                      |
| ------------------------------------------ | --------------------------------------------------- |
| `src/components/visuals/Singularity.astro` | Markup, CSS fallback, pause button                  |
| `src/lib/graphics/singularity/lensing.ts`  | Light paths, traced once into a lookup table        |
| `.../shader.ts`                            | Disk, shadow and photon ring, per pixel             |
| `.../noise.ts`                             | Seeded, tileable texture for the gas filaments      |
| `.../renderer.ts`                          | WebGL setup, atmosphere, bloom and compositing      |
| `.../geometry.ts`                          | Disk dimensions, tilt, viewport fit, star bulge     |
| `.../starfield.ts`                         | Hero-wide linked stars, lensing and cursor response |
| `.../palette.ts`                           | Color tokens and the dark and light palettes        |
| `.../config.ts`                            | Quality tiers and limits                            |
| `.../lifecycle.ts`                         | `<apex-singularity>`: observers, animation, cleanup |

## Composition

Screen lengths are multiples of the shadow radius. Disk radii are in gravitational masses and span 6 (the innermost stable orbit) to 21, seen 80° from the disk's axis and rolled 14° to echo the brand mark.

- Each light path is the same curve for a given impact parameter, so `lensing.ts` integrates it once into a 512 × 384 table. The shader only looks it up.
- The direct image gives the near band, the tails and the arch of the far side. The arch is cut off at radius 17 so it stays rounded while the tails reach further.
- A slimmer, fainter copy of the arch is mirrored under the hole. This is artistic: the true lower image is much thinner.
- A dust layer around the disk plane adds the bright band, a split strand and loose motes.
- Gas is two cross-faded layers of seeded noise in orbit, so differential rotation never winds it into fine rings. Orbital speed falls off as r^-1.5.
- The side turning toward the viewer is slightly brighter. Highlights are tinted lavender so they do not turn plain white.
- The visible canvas is 2D: atmosphere, then the shader's off-screen result, then (dark theme only) a bloom made by scaling the frame down and back up.

Light mode paints violet ink with the same geometry. Background stars bulge smoothly outward around the hole; a true point-lens made central stars whip around the ring.

## Star field

A second canvas covers the whole hero behind the content (`data-sky-scene`, `data-sky`). It shares the element's animation frame, observers and pause control.

- Stars within about 112px link into constellations. Smaller distant dust never links.
- Stars are dimmed over the text column (`data-sky-quiet`) to protect contrast, and fade at the borders.
- A mouse or pen draws links to nearby stars. The cursor never moves the stars or the black hole; the owner rejected parallax. Touch is ignored.
- Linked stars scale with area from 260 (high), 170 (balanced) or 80 (low) at 1440 x 800, with five distant stars each. Positions and speeds are fractions of the sky, so resizing never relocates them.

## Quality tiers

| Tier     | Chosen when                                              | Backing ratio cap | Frame rate |
| -------- | -------------------------------------------------------- | ----------------- | ---------- |
| high     | otherwise                                                | 2                 | 60         |
| balanced | window under 520px, coarse pointer or up to 4 CPU cores  | 1.5               | 30         |
| low      | data saver, up to 2 cores or up to 2 GB of device memory | 1                 | 30         |

The backing store is also capped at 2.6 megapixels. When 90 frames average more than 1.15 times the frame budget, the rate drops (60, then 30, then 20) and stays there. Stars never change while visible.

## Lifecycle and accessibility

- `data-state` is `running`, `paused` (offscreen or hidden tab; resumes by itself) or `static` (reduced motion or the pause button). Only `running` requests animation frames.
- The canvas is `aria-hidden`, takes no pointer events and never holds focus. The pause button is outside the hidden subtree, and its choice is stored in `apexvoid-motion`.
- Without JavaScript, a 2D context or WebGL 2, the CSS composition stays in place (and the star field is not drawn).

## Testing hook

Dispatch `singularity:seek` with `{ time, tier }` on the element to freeze a reproducible frame with the cursor effect at rest. `element.stats()` reports state, frame count, tier, star count and size. Noise and stars are seeded, so on one machine a frame depends only on time, tier, theme and canvas size. Pixel baselines are not committed because rasterization differs between machines.
