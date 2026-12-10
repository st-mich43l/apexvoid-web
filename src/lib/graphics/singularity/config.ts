import type { DeviceHints, QualityProfile, QualityTier } from './types';

export const SEED = 0x41564f49;
/** Animation time of the single frame shown under reduced motion. */
export const STILL_TIME = 8;
export const MOTION_STORAGE_KEY = 'apexvoid-motion';
/** Largest backing store, in device pixels, for any tier. */
export const MAX_PIXELS = 1_600_000;

export const PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    particles: 2600,
    stars: 130,
    glowRings: 34,
    dprCap: 1.5,
    // The fastest material moves about 24 px/s, so 30 fps is already smooth.
    fps: 30,
  },
  balanced: {
    tier: 'balanced',
    particles: 850,
    stars: 90,
    glowRings: 26,
    dprCap: 1.15,
    fps: 30,
  },
  low: {
    tier: 'low',
    particles: 600,
    stars: 45,
    glowRings: 18,
    dprCap: 1,
    fps: 24,
  },
};

export function chooseTier(hints: DeviceHints): QualityTier {
  if (hints.saveData || hints.cores <= 2 || (hints.memory ?? 8) <= 2)
    return 'low';
  if (hints.width < 520 || hints.coarsePointer || hints.cores <= 4)
    return 'balanced';
  return 'high';
}

export const lowerTier = (tier: QualityTier): QualityTier =>
  tier === 'high' ? 'balanced' : 'low';

/** True when the measured frame interval misses the tier's budget badly. */
export const missesBudget = (averageMs: number, fps: number) =>
  averageMs > (1000 / fps) * 1.35;

export const pixelRatio = (
  device: number,
  cap: number,
  width: number,
  height: number,
) =>
  Math.min(
    device || 1,
    cap,
    Math.sqrt(MAX_PIXELS / Math.max(1, width * height)),
  );
