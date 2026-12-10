/**
 * Artistic approximation of a lensed accretion disk. All lengths are measured
 * in event horizon radii. This is not a relativistic ray tracer.
 */
import type { Point, Viewport } from './types';

export const DISK = {
  inner: 1.5,
  outer: 3.9,
  /** Vertical compression of the inclined disk. */
  flatten: 0.22,
  /** Screen roll, matching the diagonal disk of the brand mark. */
  roll: (-14 * Math.PI) / 180,
  /** Radians per second at the inner edge. */
  angularSpeed: 0.24,
} as const;

export const SHADOW_RADIUS = 1;

/** Radius of the arc that far-side light forms above the event horizon. */
export const lensedRadius = (radius: number) =>
  1.12 + (radius - DISK.inner) * 0.3;

/** Radius of the thinner secondary image below the event horizon. */
export const underRadius = (radius: number) =>
  1.07 + (radius - DISK.inner) * 0.075;

/** Keplerian falloff: inner material orbits faster than outer material. */
export const orbitalSpeed = (radius: number) =>
  DISK.angularSpeed * Math.pow(DISK.inner / radius, 1.5);

/**
 * Projects a disk point to the screen plane. The near half (sin >= 0) is a
 * flat inclined ellipse. The far half bends up around the event horizon, and
 * both meet at the sides.
 */
export function projectDisk(
  radius: number,
  cos: number,
  sin: number,
  out: Point,
): Point {
  if (sin >= 0) {
    out.x = radius * cos;
    out.y = radius * sin * DISK.flatten;
    return out;
  }
  const behind = -sin;
  // Zero slope at the sides keeps the two halves joined without a kink.
  const bend = 1 - Math.pow(1 - Math.pow(behind, 1.6), 2);
  const arc = lensedRadius(radius);
  const flat = radius * DISK.flatten;
  out.x = cos * (radius + (arc - radius) * bend);
  out.y = -behind * (flat + (arc - flat) * bend);
  return out;
}

/** Secondary image of far-side light, wrapping below the event horizon. */
export function projectUnder(
  radius: number,
  cos: number,
  sin: number,
  out: Point,
): Point {
  const arc = underRadius(radius);
  out.x = cos * arc;
  out.y = -sin * arc;
  return out;
}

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
