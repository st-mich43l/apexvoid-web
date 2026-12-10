import type { ThemeName } from './types';

/** Centralized graphics color tokens. */
export const COLORS = {
  deepVoid: '#09090B',
  deepCosmicPurple: '#4C1D95',
  galacticPurple: '#6D28D9',
  signatureViolet: '#7C3AED',
  nebulaPurple: '#A855F7',
  starlightLavender: '#C4B5FD',
  photonWhite: '#F5F3FF',
} as const;

/** A color at a position: a radius for gas, a screen radius for the gap. */
type Stops = readonly (readonly [number, string])[];
/** A linear color of luminance 1, so it changes hue and not brightness. */
type Tint = readonly [number, number, number];

function tint(hex: string): Tint {
  const [r, g, b] = rgb(hex).map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [r / luminance, g / luminance, b / luminance];
}

export interface DiskPalette {
  /** Hue of the gas, by the radius that glows at that temperature. */
  gas: Stops;
  /** The dim light between the shadow's center and the ring, by screen radius. */
  gap: Stops;
  photonRing: string;
  halo: string;
  /**
   * Tints laid over the gas by place: the crest of the near rim and the warm
   * streak on the shoulders, the shadowed strands, and the disk's underside.
   */
  warm: Tint;
  slate: Tint;
  dusk: Tint;
}

const {
  deepCosmicPurple: deep,
  galacticPurple: galactic,
  signatureViolet: violet,
  starlightLavender: lavender,
  photonWhite: photon,
} = COLORS;

/**
 * The two dark palettes share their positions: `reference` takes the colors of
 * the reference render (kept outside git), `brand` maps them onto the brand.
 */
export const palette = {
  reference: {
    gas: [
      [5, '#F2E1E4'],
      [5.4, '#EED8DD'],
      [5.8, '#E4CED6'],
      [6.2, '#E1CCD6'],
      [6.6, '#E8D3DB'],
      [7, '#FAE7E9'],
      [7.44, '#EFDADF'],
      [7.87, '#E5D0D9'],
      [8.31, '#E3D0DD'],
      [8.74, '#C8BFDE'],
      [9.18, '#D7CEEA'],
      [9.62, '#E3D2E6'],
      [10.05, '#D3BBCC'],
      [10.49, '#DECBD8'],
      [10.92, '#CEB7C8'],
      [11.36, '#C29CA8'],
      [11.8, '#7E6A8C'],
      [12.85, '#5C4F74'],
      [14.2, '#76607A'],
      [16, '#6A7196'],
      [17.8, '#4E5A80'],
      [19.6, '#5E5470'],
      [22.3, '#3B4560'],
    ],
    gap: [
      [0.72, '#000000'],
      [0.85, '#150E13'],
      [0.95, '#261A21'],
      [1.03, '#322531'],
      [1.12, '#4B353D'],
      [1.17, '#553B43'],
    ],
    photonRing: '#9FA3D9',
    halo: '#8A5560',
    warm: [1.62, 0.84, 0.69],
    slate: [0.78, 0.97, 1.9],
    dusk: [1.9, 0.72, 0.78],
  },
  brand: {
    gas: [
      [5, photon],
      [8.5, photon],
      [9, lavender],
      [10, photon],
      [11.5, lavender],
      [12.5, violet],
      [13.5, deep],
      [15, lavender],
      [17, violet],
      [19, deep],
      [21, violet],
      [24, deep],
    ],
    gap: [
      [0.72, '#000000'],
      [0.95, '#140A26'],
      [1.17, '#2E1560'],
    ],
    photonRing: lavender,
    halo: violet,
    warm: tint(lavender),
    slate: tint(violet),
    dusk: tint(deep),
  },
} as const satisfies Record<string, DiskPalette>;

/** The dark theme's disk colors. Change this one name to switch. */
export const ACTIVE_PALETTE: keyof typeof palette = 'reference';

/** The light theme draws the same geometry as violet ink on white paper. */
export const INK = {
  /** From dim gas to the brightest, which reads as the paper showing through. */
  gas: ['#1E0B45', deep, galactic, '#9F85F0', '#DDD3FC'],
  /** The shadow's center, then the gap around it. */
  shadow: ['#12041F', '#341466'],
  photonRing: lavender,
} as const;

export interface ThemeLook {
  /** Strength of the glow around bright gas; light pages have none. */
  bloom: number;
  /** Brightness before tone mapping. */
  exposure: number;
}

export const LOOKS: Record<ThemeName, ThemeLook> = {
  dark: { bloom: 0.2, exposure: 1 },
  light: { bloom: 0, exposure: 1 },
};

export function rgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function rgba(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}
