# Visual architecture: the procedural singularity

The homepage black hole is drawn at runtime with native Canvas 2D. It is an artistic approximation, not a relativistic simulation.

## Files

| File                                       | Responsibility                                            |
| ------------------------------------------ | --------------------------------------------------------- |
| `src/components/visuals/Singularity.astro` | Markup, CSS fallback, pause button                        |
| `src/lib/graphics/singularity/geometry.ts` | Disk projection, lensing, orbital speed, viewport fit     |
| `.../particles.ts`                         | Seeded particles and stars in typed arrays                |
| `.../palette.ts`                           | Color tokens and the dark and light palettes              |
| `.../config.ts`                            | Quality tiers and limits                                  |
| `.../renderer.ts`                          | Cached layers and per-frame drawing                       |
| `.../lifecycle.ts`                         | `<apex-singularity>`: observers, animation frame, cleanup |

## Composition

All lengths are multiples of the event horizon radius. The disk spans radii 1.5 to 3.9, inclined and rolled 14° to echo the brand mark.

- The near half of the disk is a flat ellipse that crosses in front of the horizon.
- The far half bends up into an arc above it, and a faint secondary image wraps below. The halves meet at the sides with no kink.
- Stars are displaced and stretched with the point-mass lens equation.
- Orbital speed falls off as r^-1.5, with a slow spiral density wave on top.

Draw order is the depth sort: atmosphere and far-side glow, stars, far-side particles, horizon and photon ring, near-side glow, near-side particles. The atmosphere, glow and horizon are cached in offscreen canvases and redrawn only on resize, theme or tier change.

Dark mode screens light (`screen` keeps dense violet from clipping to pink); light mode paints normally. Geometry is identical in both.

## Quality tiers

| Tier     | Chosen when                                              | Particles | Backing ratio cap | Frame rate |
| -------- | -------------------------------------------------------- | --------- | ----------------- | ---------- |
| high     | otherwise                                                | 2600      | 1.5               | 30         |
| balanced | window under 520px, coarse pointer or up to 4 CPU cores  | 1100      | 1.25              | 30         |
| low      | data saver, up to 2 cores or up to 2 GB of device memory | 600       | 1                 | 24         |

The backing store is also capped at 1.6 megapixels. A tier steps down, never back up, when 90 frames average more than 1.35 times the frame budget. Streaks use solid tone steps instead of a gradient stroke because per-pixel gradient shading and stroke width dominated frame cost.

## Lifecycle and accessibility

- `data-state` is `running`, `paused` (offscreen or hidden tab; resumes by itself) or `static` (reduced motion or the pause button). Only `running` requests animation frames.
- The canvas is `aria-hidden`, takes no pointer events and never holds focus. The pause button is outside the hidden subtree, and its choice is stored in `apexvoid-motion`.
- Without JavaScript or a 2D context, the CSS composition stays in place.

## Testing hook

Dispatch `singularity:seek` with `{ time, tier }` on the element to freeze a reproducible frame. `element.stats()` reports state, frame count, tier, particle count and size. Particles are seeded, so a frame depends only on time, tier, theme and canvas size. Pixel baselines are not committed because rasterization differs between machines.
