# Visual architecture: the procedural singularity

The homepage black hole is drawn at runtime by a WebGL 2 fragment shader. The light bending follows a non-rotating (Schwarzschild) black hole; the gas, colors and brightness are artistic.

## Files

| File                                       | Responsibility                                      |
| ------------------------------------------ | --------------------------------------------------- |
| `src/components/visuals/Singularity.astro` | Markup, CSS fallback, pause button                  |
| `src/lib/graphics/singularity/lensing.ts`  | Light paths, traced once into a lookup table        |
| `.../shader.ts`                            | Disk, shadow, photon ring; bloom and tone mapping   |
| `.../noise.ts`                             | Seeded, tileable two-channel texture for the gas    |
| `.../renderer.ts`                          | WebGL passes, render targets, atmosphere            |
| `.../geometry.ts`                          | Disk dimensions, tilt, viewport fit, star bulge     |
| `.../starfield.ts`                         | Hero-wide linked stars, lensing and cursor response |
| `.../palette.ts`                           | Color tokens and the dark and light palettes        |
| `.../config.ts`                            | Quality tiers and limits                            |
| `.../lifecycle.ts`                         | `<apex-singularity>`: observers, animation, cleanup |

## Composition

Screen lengths are multiples of the shadow radius. Disk radii are in gravitational masses and span 6 (the innermost stable orbit) to 21, seen 80° from the disk's axis and rolled 14° to echo the brand mark.

- Each light path is the same curve for a given impact parameter, so `lensing.ts` integrates it once into a 512 × 384 table. The shader only looks it up.
- The direct image gives the near band, the tails and the arch of the far side. The arch is cut off at radius 17 so it stays rounded while the tails reach further.
- The same table gives the true lensed images: the second and third crossings of the disk plane. They are only traced in a thin shell outside the shadow, where they hug it and stack into the photon ring.
- A fainter copy of the arch is mirrored under the hole. This is artistic: the true lower image is much thinner.
- A dust layer around the disk plane adds the bright band, a split strand and loose motes.
- Gas is two cross-faded layers of seeded noise in orbit, so differential rotation never winds it into fine rings. Orbital speed falls off as r^-1.5. Each layer mixes strands at three scales, pushed in and out by slow eddies, with softer clumps on top. The noise texture holds domain-warped fBm with ridged octaves (strands) and rounder fBm (clumps).
- Temperature falls outward as r^-0.8 from the last stable orbit; gas inside it thins out as it falls. The palette is a ramp from deep violet (cool) through violet and lavender to near white (hot).
- Each crossing is shifted by gravity and by the gas's orbital motion (Schwarzschild redshift and Doppler factor g). Brightness scales as g^1.45 and temperature as g^0.7: physical in direction, softened in strength, so the approaching left side is hotter and brighter without the receding side vanishing.
- Dark theme: the shader writes unbounded linear light to a half-float target (8-bit if `EXT_color_buffer_float` is missing). A dual-filter (Kawase) blur of six half-size levels, fed only by light above a soft threshold, makes the bloom. A composite pass adds it, applies the ACES film curve, keeps the hottest gas lavender, dithers by about one level to stop banding, and fades the border. The visible canvas stays 2D: atmosphere, then this result.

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
