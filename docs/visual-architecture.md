# Visual architecture: the procedural singularity

The homepage black hole is drawn at runtime with native Canvas 2D. It is an artistic approximation, not a relativistic simulation.

## Files

| File                                       | Responsibility                                            |
| ------------------------------------------ | --------------------------------------------------------- |
| `src/components/visuals/Singularity.astro` | Markup, CSS fallback, pause button                        |
| `src/lib/graphics/singularity/geometry.ts` | Disk projection, lensing, orbital speed, viewport fit     |
| `.../particles.ts`                         | Seeded particles in typed arrays                          |
| `.../starfield.ts`                         | Hero-wide linked stars, lensing and cursor response       |
| `.../palette.ts`                           | Color tokens and the dark and light palettes              |
| `.../config.ts`                            | Quality tiers and limits                                  |
| `.../renderer.ts`                          | Cached layers and per-frame drawing                       |
| `.../lifecycle.ts`                         | `<apex-singularity>`: observers, animation frame, cleanup |

## Composition

All lengths are multiples of the event horizon radius. The disk spans radii 1.5 to 3.9, inclined and rolled 14° to echo the brand mark.

- The near half of the disk is a flat ellipse that crosses in front of the horizon.
- The far half bends up into an arc above it, and a faint secondary image wraps below. The halves meet at the sides with no kink.
- Background stars bulge smoothly outward around the hole. A true point-lens made central stars whip around the ring.
- Orbital speed falls off as r^-1.5, with a slow spiral density wave on top.

Draw order is the depth sort: atmosphere and far-side glow, far-side particles, horizon and photon ring, near-side glow, near-side particles. The atmosphere, glow and horizon are cached in offscreen canvases and redrawn only on resize, theme or tier change.

Dark mode screens light (`screen` keeps dense violet from clipping to pink); light mode paints normally. Geometry is identical in both.

## Star field

A second canvas covers the whole hero behind the content (`data-sky-scene`, `data-sky`). It shares the element's animation frame, observers and pause control.

- Stars within about 112px link into constellations. Smaller distant dust never links.
- Stars are dimmed over the text column (`data-sky-quiet`) to protect contrast, and fade at the borders.
- A mouse or pen pulls nearby stars and draws links to them, with a small parallax shift of the stars and black hole. Touch is ignored so scrolling stays natural.
- Linked stars scale with area from 260 (high), 170 (balanced) or 80 (low) at 1440 x 800, with five distant stars each. Positions and speeds are fractions of the sky, so resizing never relocates them.

## Quality tiers

| Tier     | Chosen when                                              | Particles | Backing ratio cap | Frame rate |
| -------- | -------------------------------------------------------- | --------- | ----------------- | ---------- |
| high     | otherwise                                                | 2600      | 1.5               | 60         |
| balanced | window under 520px, coarse pointer or up to 4 CPU cores  | 850       | 1.15              | 30         |
| low      | data saver, up to 2 cores or up to 2 GB of device memory | 600       | 1                 | 30         |

The backing store is also capped at 1.6 megapixels. When 90 frames average more than 1.15 times the frame budget, the rate drops (60, then 30, then 20) and stays there. Particles and stars never change while visible. Streaks use solid tone steps instead of a gradient stroke because per-pixel gradient shading and stroke width dominated frame cost.

## Lifecycle and accessibility

- `data-state` is `running`, `paused` (offscreen or hidden tab; resumes by itself) or `static` (reduced motion or the pause button). Only `running` requests animation frames.
- The canvas is `aria-hidden`, takes no pointer events and never holds focus. The pause button is outside the hidden subtree, and its choice is stored in `apexvoid-motion`.
- Without JavaScript or a 2D context, the CSS composition stays in place.

## Testing hook

Dispatch `singularity:seek` with `{ time, tier }` on the element to freeze a reproducible frame with the cursor effect at rest. `element.stats()` reports state, frame count, tier, particle count and size. Particles are seeded, so a frame depends only on time, tier, theme and canvas size. Pixel baselines are not committed because rasterization differs between machines.
