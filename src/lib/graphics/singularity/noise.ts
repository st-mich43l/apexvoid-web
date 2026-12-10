import { createRandom } from './random';

export const NOISE_SIZE = 512;
/** Channels per texel: filaments, then clumps. */
export const NOISE_CHANNELS = 2;

type Field = (u: number, v: number) => number;

/**
 * Seeded gradient noise with px by py cells over the unit square, so it tiles
 * in both directions. Returns roughly -0.7 to 0.7.
 */
function periodicGradient(random: () => number, px: number, py: number): Field {
  const gx = new Float32Array(px * py);
  const gy = new Float32Array(px * py);
  for (let i = 0; i < px * py; i++) {
    const angle = random() * Math.PI * 2;
    gx[i] = Math.cos(angle);
    gy[i] = Math.sin(angle);
  }
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const wrap = (value: number, period: number) =>
    ((value % period) + period) % period;
  return (u, v) => {
    const x = u * px;
    const y = v * py;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = x - x0;
    const ty = y - y0;
    const ix0 = wrap(x0, px);
    const ix1 = wrap(x0 + 1, px);
    const iy0 = wrap(y0, py) * px;
    const iy1 = wrap(y0 + 1, py) * px;
    const a = gx[iy0 + ix0] * tx + gy[iy0 + ix0] * ty;
    const b = gx[iy0 + ix1] * (tx - 1) + gy[iy0 + ix1] * ty;
    const c = gx[iy1 + ix0] * tx + gy[iy1 + ix0] * (ty - 1);
    const d = gx[iy1 + ix1] * (tx - 1) + gy[iy1 + ix1] * (ty - 1);
    const fu = fade(tx);
    const top = a + (b - a) * fu;
    const bottom = c + (d - c) * fu;
    return top + (bottom - top) * fade(ty);
  };
}

/** Rescales to a mean of 0.5 and a fixed spread, then quantizes to bytes. */
function quantize(
  values: Float32Array,
  spread: number,
  target: Uint8Array,
  channel: number,
) {
  let mean = 0;
  for (const value of values) mean += value;
  mean /= values.length;
  let variance = 0;
  for (const value of values) variance += (value - mean) ** 2;
  const deviation = Math.sqrt(variance / values.length) || 1;
  for (let i = 0; i < values.length; i++) {
    const level = 0.5 + ((values[i] - mean) / deviation) * spread;
    target[i * NOISE_CHANNELS + channel] = Math.round(
      255 * Math.min(1, Math.max(0, level)),
    );
  }
}

/**
 * Tileable texture for the disk gas. x runs once around the disk and y across
 * its width, so features are stretched along x.
 *
 * - Channel 0: domain-warped fBm with ridged octaves, for thin wavy strands.
 * - Channel 1: softer clumps of denser and thinner gas.
 */
export function createNoise(seed: number, size = NOISE_SIZE): Uint8Array {
  const random = createRandom(seed);
  const field = (px: number, py: number) => periodicGradient(random, px, py);

  const warp = [field(2, 5), field(4, 10)];
  const strands = [
    { noise: field(3, 16), weight: 1, ridge: 0 },
    { noise: field(6, 34), weight: 0.62, ridge: 0.55 },
    { noise: field(12, 70), weight: 0.4, ridge: 0.75 },
    { noise: field(24, 140), weight: 0.24, ridge: 0.6 },
    { noise: field(48, 256), weight: 0.13, ridge: 0.3 },
  ];
  const clumps = [
    { noise: field(4, 6), weight: 1 },
    { noise: field(8, 12), weight: 0.55 },
    { noise: field(16, 24), weight: 0.3 },
    { noise: field(32, 48), weight: 0.16 },
  ];

  const filament = new Float32Array(size * size);
  const clump = new Float32Array(size * size);
  for (let row = 0; row < size; row++) {
    const v = row / size;
    for (let column = 0; column < size; column++) {
      const u = column / size;
      // Bends the strands so they waver instead of running as perfect circles.
      const bend = warp[0](u, v) + 0.5 * warp[1](u + 0.31, v + 0.57);
      const wu = u + bend * 0.02;
      const wv = v + bend * 0.045;
      let strand = 0;
      for (const { noise, weight, ridge } of strands) {
        const n = noise(wu, wv);
        // A ridge peaks where the noise crosses zero: a thin bright line.
        strand += weight * ((1 - ridge) * n + ridge * (0.45 - Math.abs(n)));
      }
      let lump = 0;
      for (const { noise, weight } of clumps) lump += weight * noise(u, v);
      filament[row * size + column] = strand;
      clump[row * size + column] = lump;
    }
  }

  const texture = new Uint8Array(size * size * NOISE_CHANNELS);
  quantize(filament, 0.2, texture, 0);
  quantize(clump, 0.2, texture, 1);
  return texture;
}
