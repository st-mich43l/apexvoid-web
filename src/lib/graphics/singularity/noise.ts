import { createRandom } from './random';

export const NOISE_SIZE = 256;
/** Channels per texel: density, temperature, then two that bend the flow. */
export const NOISE_CHANNELS = 4;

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

/**
 * Tileable, smooth noise for the flowing gas: three octaves and no fine grain.
 * x runs around the disk and y across it. Each channel has a mean of 0.5.
 */
export function createNoise(seed: number, size = NOISE_SIZE): Uint8Array {
  const random = createRandom(seed);
  const texture = new Uint8Array(size * size * NOISE_CHANNELS);
  const values = new Float32Array(size * size);
  for (let channel = 0; channel < NOISE_CHANNELS; channel++) {
    const octaves = [
      { noise: periodicGradient(random, 4, 4), weight: 1 },
      { noise: periodicGradient(random, 8, 8), weight: 0.45 },
      { noise: periodicGradient(random, 16, 16), weight: 0.18 },
    ];
    let mean = 0;
    for (let i = 0; i < values.length; i++) {
      const u = (i % size) / size;
      const v = Math.floor(i / size) / size;
      let value = 0;
      for (const { noise, weight } of octaves) value += weight * noise(u, v);
      values[i] = value;
      mean += value;
    }
    mean /= values.length;
    let variance = 0;
    for (const value of values) variance += (value - mean) ** 2;
    const deviation = Math.sqrt(variance / values.length) || 1;
    for (let i = 0; i < values.length; i++) {
      const level = 0.5 + ((values[i] - mean) / deviation) * 0.2;
      texture[i * NOISE_CHANNELS + channel] = Math.round(
        255 * Math.min(1, Math.max(0, level)),
      );
    }
  }
  return texture;
}
