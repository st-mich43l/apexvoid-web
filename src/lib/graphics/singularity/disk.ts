/**
 * The gas: a thin, flared disk around the hole. Radii are in gravitational
 * masses (see lensing.ts). The shader marches light through the density built
 * here and colors what it collects by the gas temperature.
 *
 * The temperature law and the redshift are physical. How bright each radius
 * is, how opaque it is, and how strongly the Doppler effect shows are art
 * direction, calibrated against the reference render (kept outside git).
 */
import { DISK } from './geometry';
import { rgb } from './palette';

export const BEAMING = {
  /** Brightness follows the shift to this power; physics says 3. */
  exponent: 2.2,
  /**
   * Share of the orbital speed that enters the Doppler shift. At full strength
   * the receding side all but disappears, which the reference does not.
   */
  doppler: 0.14,
  /** The shift at which gas shows exactly the brightness listed below. */
  reference: 0.8,
} as const;

export const PROFILE_SIZE = 512;
/** The profile texture spans radius 0 to this. */
export const PROFILE_RADIUS = 32;
export const CHROMA_SIZE = 256;
/** Observed temperatures at the two ends of the color lookup. */
export const CHROMA_RANGE = [0.3, 1.25] as const;

/**
 * Radius, vertical optical depth and displayed brightness (linear, 0 to 1) of
 * the gas. Opaque out to 13, then a veil that only adds up when seen edge-on.
 */
export const RADIAL: readonly (readonly [number, number, number])[] = [
  [3.4, 0, 0],
  [4.4, 0.03, 0.05],
  [4.9, 0.1, 0.1],
  [5.05, 4, 0.78],
  [5.4, 4, 0.73],
  [5.8, 4, 0.66],
  [6.2, 4, 0.64],
  [6.6, 4, 0.69],
  [7, 4, 0.84],
  [7.44, 4, 0.74],
  [7.87, 4, 0.66],
  [8.31, 4, 0.67],
  [8.74, 4, 0.55],
  [9.18, 4, 0.65],
  [9.62, 4, 0.68],
  [10.05, 4, 0.54],
  [10.49, 4, 0.63],
  [10.92, 3.6, 0.5],
  [11.36, 3, 0.36],
  [11.8, 2.2, 0.21],
  [12.23, 1.6, 0.115],
  [12.67, 1.1, 0.065],
  [14, 1.5, 0.028],
  [17, 1.5, 0.045],
  [18.5, 1.6, 0.034],
  [22.4, 1.2, 0.022],
  [23.4, 0, 0],
];

/** Gravitational redshift of gas on a circular orbit. */
export const gravity = (r: number) => Math.sqrt(1 - 3 / Math.max(r, 3.2));

/**
 * Temperature as seen from far away, before the Doppler shift: a thin disk's
 * r^-3/4, redshifted. 1 at the inner edge of the gas.
 */
export const observedTemperature = (r: number) => {
  const at = (radius: number) => radius ** -0.75 * gravity(radius);
  return at(Math.max(r, DISK.edge)) / at(DISK.edge);
};

/** Narkowicz's fit of the ACES film curve. */
export const film = (x: number) =>
  (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);

/** The light that the film curve turns into the displayed brightness y. */
export function inverseFilm(y: number): number {
  const a = 2.43 * y - 2.51;
  const b = 0.59 * y - 0.03;
  const c = 0.14 * y;
  return (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

/** Linear interpolation over the rows of a table sorted by its first column. */
function interpolate(
  table: readonly (readonly number[])[],
  x: number,
  column: number,
) {
  const next = table.findIndex((row) => row[0] >= x);
  if (next === 0) return table[0][column];
  if (next < 0) return table[table.length - 1][column];
  const [low, high] = [table[next - 1], table[next]];
  const t = (x - low[0]) / (high[0] - low[0]);
  return low[column] + (high[column] - low[column]) * t;
}

/**
 * Two values per radius: extinction per unit length in the midplane, and the
 * light the gas gives off per unit of optical depth.
 */
export function buildProfile(): Float32Array {
  const profile = new Float32Array(PROFILE_SIZE * 2);
  for (let i = 0; i < PROFILE_SIZE; i++) {
    const r = ((i + 0.5) / PROFILE_SIZE) * PROFILE_RADIUS;
    const depth = interpolate(RADIAL, r, 1);
    const scale = DISK.flare * Math.max(r, 1) * Math.sqrt(2 * Math.PI);
    const shift = gravity(r) / BEAMING.reference;
    profile[i * 2] = depth / scale;
    profile[i * 2 + 1] =
      inverseFilm(interpolate(RADIAL, r, 2)) / shift ** BEAMING.exponent;
  }
  return profile;
}

const linear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

/**
 * The color lookup, indexed by observed temperature. Stops are given by the
 * radius that glows at that temperature. Colors are linear and scaled to a
 * luminance of 1, so they carry hue only.
 */
export function buildChroma(
  stops: readonly (readonly [number, string])[],
): Float32Array {
  const table = stops
    .map(([radius, hex]) => {
      const color = rgb(hex).map(linear);
      const y = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
      return [observedTemperature(radius), ...color.map((v) => v / y)];
    })
    .sort((a, b) => a[0] - b[0]);
  const [min, max] = CHROMA_RANGE;
  const lut = new Float32Array(CHROMA_SIZE * 4);
  for (let i = 0; i < CHROMA_SIZE; i++) {
    const s = min + ((i + 0.5) / CHROMA_SIZE) * (max - min);
    for (let channel = 0; channel < 3; channel++)
      lut[i * 4 + channel] = interpolate(table, s, channel + 1);
    lut[i * 4 + 3] = 1;
  }
  return lut;
}
