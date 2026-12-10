/**
 * Layout of the black hole. Screen lengths are measured in shadow radii, disk
 * radii in gravitational masses (see lensing.ts).
 */
import type { Viewport } from './types';

export const DISK = {
  /** Innermost stable orbit of a non-rotating black hole. */
  inner: 6,
  outer: 21,
  /** Reach of the lensed far side, which forms the halo around the shadow. */
  halo: 17,
  /** Angle between the disk's axis and the line of sight. */
  inclination: (80 * Math.PI) / 180,
  /** Screen roll, matching the diagonal disk of the brand mark. */
  roll: (-14 * Math.PI) / 180,
  /** Radians per second at the inner edge. */
  angularSpeed: 0.32,
} as const;

/**
 * Lensing of the background around the black hole: a smooth outward bulge.
 * A true point-lens flings a star around the ring as it passes the center,
 * which reads as erratic motion.
 */
export const lensedDistance = (distance: number) =>
  distance * (1 + 0.45 * Math.exp(-((distance / 2.2) ** 2)));

export function layoutViewport(width: number, height: number): Viewport {
  const unit = Math.min(width / 8.6, height / 5.6);
  return { width, height, unit, cx: width / 2, cy: height / 2 + unit * 0.15 };
}
