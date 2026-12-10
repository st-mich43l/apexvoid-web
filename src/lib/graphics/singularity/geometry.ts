/**
 * Layout of the black hole. Screen lengths are measured in shadow radii, disk
 * radii in gravitational masses (see lensing.ts).
 */
import type { Viewport } from './types';

export const DISK = {
  /** Innermost stable orbit of a non-rotating black hole. */
  isco: 6,
  /**
   * Where the gas ends on the inside. Light still reaches us from the gas
   * plunging past the last stable orbit, which sets the ring's inner edge.
   */
  edge: 5,
  /** The gas has faded to nothing here. */
  outer: 24,
  /** Angle between the disk's axis and the line of sight: almost edge-on. */
  inclination: (87 * Math.PI) / 180,
  /** Scale height of the gas, as a share of the radius. */
  flare: 0.028,
  /** Screen roll, matching the diagonal disk of the brand mark. */
  roll: (-14 * Math.PI) / 180,
  /** Radians per second at the last stable orbit. */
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

/**
 * Where the band's tails fade out, in shadow radii along the disk. The disk
 * itself reaches much further than the canvas does.
 */
export const TAIL = { from: 3.6, to: 4.4 } as const;
