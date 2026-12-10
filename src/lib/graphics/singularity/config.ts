import type { DeviceHints, QualityProfile, QualityTier } from './types';

export const SEED = 0x41564f49;
/** Animation time of the single frame shown under reduced motion. */
export const STILL_TIME = 8;
export const MOTION_STORAGE_KEY = 'apexvoid-motion';
/** Largest backing store, in device pixels, for any tier. */
export const MAX_PIXELS = 2_600_000;

export const PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    march: 192,
    samples: 4,
    volumeScale: 1,
    stars: 260,
    dprCap: 2,
    fps: 60,
  },
  balanced: {
    tier: 'balanced',
    march: 128,
    samples: 2,
    volumeScale: 1,
    stars: 170,
    dprCap: 1.5,
    // A rate phones can hold beats one they keep missing.
    fps: 30,
  },
  low: {
    tier: 'low',
    march: 80,
    samples: 1,
    volumeScale: 0.75,
    stars: 80,
    dprCap: 1,
    fps: 30,
  },
};

export function chooseTier(hints: DeviceHints): QualityTier {
  if (hints.saveData || hints.cores <= 2 || (hints.memory ?? 8) <= 2)
    return 'low';
  if (hints.width < 520 || hints.coarsePointer || hints.cores <= 4)
    return 'balanced';
  return 'high';
}

/** The next steadier rate for a device that cannot keep up. */
export const slowerRate = (fps: number) => (fps > 30 ? 30 : 20);

/**
 * True when enough frames are being dropped to look uneven. A lower rate held
 * steadily reads better than a higher one that stutters.
 */
export const missesBudget = (averageMs: number, fps: number) =>
  averageMs > (1000 / fps) * 1.15;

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
