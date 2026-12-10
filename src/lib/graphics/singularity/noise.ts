import { createRandom } from './random';

export const NOISE_SIZE = 512;

/**
 * Tileable value noise that is stretched along x, so that wrapped around the
 * disk it reads as long filaments of gas.
 */
export function createNoise(seed: number, size = NOISE_SIZE): Uint8Array {
  const random = createRandom(seed);
  const total = new Float32Array(size * size);
  const octaves = [
    { across: 6, along: 24, weight: 0.5 },
    { across: 12, along: 56, weight: 0.32 },
    { across: 28, along: 120, weight: 0.18 },
  ];
  const ease = (t: number) => t * t * (3 - 2 * t);
  for (const { across, along, weight } of octaves) {
    const lattice = Float32Array.from({ length: across * along }, random);
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * along;
      const y0 = Math.floor(fy);
      const ty = ease(fy - y0);
      const top = (y0 % along) * across;
      const bottom = ((y0 + 1) % along) * across;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * across;
        const x0 = Math.floor(fx);
        const tx = ease(fx - x0);
        const x1 = (x0 + 1) % across;
        const a = lattice[top + x0] * (1 - tx) + lattice[top + x1] * tx;
        const b = lattice[bottom + x0] * (1 - tx) + lattice[bottom + x1] * tx;
        total[y * size + x] += (a * (1 - ty) + b * ty) * weight;
      }
    }
  }
  return Uint8Array.from(total, (value) => Math.round(value * 255));
}
