import { DISK, orbitalSpeed } from './geometry';

export const BANDS = 5;
export const BATCHES = 4;
const DUST_BAND = BANDS - 1;

/** Struct-of-arrays storage, sorted so each draw bucket is contiguous. */
export interface ParticleField {
  count: number;
  radius: Float32Array;
  phase: Float32Array;
  speed: Float32Array;
  /** Arc length of the motion streak, in radians. */
  trail: Float32Array;
  /** Start index of every band/batch bucket, plus the final end index. */
  buckets: Uint32Array;
}

export interface Star {
  angle: number;
  /** 0 at the center, 1 at the edge of the star field. */
  distance: number;
  size: number;
  phase: number;
}

/** Mulberry32: small, fast and reproducible. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createParticles(seed: number, count: number): ParticleField {
  const random = createRandom(seed);
  const span = DISK.outer - DISK.inner;
  const filaments = Array.from(
    { length: 13 },
    () => DISK.inner + span * Math.pow(random(), 1.5),
  );
  const items = Array.from({ length: count }, () => {
    const kind = random();
    let radius: number;
    let band: number;
    if (kind < 0.06) {
      radius = DISK.outer - 0.3 + random() * 0.6;
      band = DUST_BAND;
    } else {
      if (kind < 0.66) {
        const center = filaments[Math.floor(random() * filaments.length)];
        radius = center + (random() + random() + random() - 1.5) * 0.07;
      } else {
        radius = DISK.inner + span * Math.pow(random(), 1.9);
      }
      radius = Math.min(DISK.outer, Math.max(DISK.inner, radius));
      const depth = (radius - DISK.inner) / span + (random() - 0.5) * 0.22;
      band = depth < 0.14 ? 0 : depth < 0.34 ? 1 : depth < 0.64 ? 2 : 3;
    }
    const speed = orbitalSpeed(radius);
    const seconds = band === DUST_BAND ? 0.15 : 0.7 + random() * 1.7;
    return {
      radius,
      speed,
      trail: speed * seconds,
      phase: random() * Math.PI * 2,
      bucket: band * BATCHES + Math.floor(random() * BATCHES),
    };
  });
  items.sort((a, b) => a.bucket - b.bucket);

  const field: ParticleField = {
    count,
    radius: new Float32Array(count),
    phase: new Float32Array(count),
    speed: new Float32Array(count),
    trail: new Float32Array(count),
    buckets: new Uint32Array(BANDS * BATCHES + 1),
  };
  items.forEach((item, i) => {
    field.radius[i] = item.radius;
    field.phase[i] = item.phase;
    field.speed[i] = item.speed;
    field.trail[i] = item.trail;
    field.buckets[item.bucket + 1] += 1;
  });
  for (let i = 1; i < field.buckets.length; i++)
    field.buckets[i] += field.buckets[i - 1];
  return field;
}

export function createStars(seed: number, count: number): Star[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => ({
    angle: random() * Math.PI * 2,
    distance: 0.18 + 0.82 * Math.sqrt(random()),
    size: 0.5 + random() * random() * 1.3,
    phase: random() * Math.PI * 2,
  }));
}
