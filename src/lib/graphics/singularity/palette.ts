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

/** `[offset, hex color, alpha]`, left (approaching side) to right. */
export type Stops = readonly (readonly [number, string, number])[];

export interface Palette {
  /** Screened light on dark pages, ordinary paint on light pages. */
  blend: GlobalCompositeOperation;
  /** One gradient and stroke width per particle band. */
  bands: readonly { stops: Stops; width: number }[];
  glow: Stops;
  glowAlpha: number;
  atmosphere: readonly [string, number];
  star: readonly [string, number];
  core: string;
  halo: readonly [string, number];
  /** Photon ring strokes, widest first: width in horizon radii. */
  ring: readonly { width: number; stops: Stops }[];
}

const {
  deepCosmicPurple: deep,
  galacticPurple: galactic,
  signatureViolet: violet,
  nebulaPurple: nebula,
  starlightLavender: lavender,
  photonWhite: photon,
} = COLORS;

const ramp = (
  left: string,
  middle: string,
  right: string,
  alpha: number,
): Stops => [
  [0, left, alpha],
  [0.5, middle, alpha * 0.8],
  [1, right, alpha * 0.5],
];

export const PALETTES: Record<ThemeName, Palette> = {
  dark: {
    blend: 'screen',
    bands: [
      { stops: ramp(photon, lavender, nebula, 0.62), width: 1.5 },
      { stops: ramp(lavender, nebula, violet, 0.58), width: 1.3 },
      { stops: ramp(nebula, violet, galactic, 0.56), width: 1.2 },
      { stops: ramp(violet, galactic, deep, 0.54), width: 1.1 },
      { stops: ramp(lavender, nebula, violet, 0.3), width: 1.1 },
    ],
    glow: ramp(nebula, violet, deep, 1),
    glowAlpha: 0.145,
    atmosphere: [galactic, 0.24],
    star: [lavender, 0.6],
    core: '#020104',
    halo: [violet, 0.42],
    ring: [
      { width: 0.2, stops: ramp(nebula, violet, galactic, 0.3) },
      { width: 0.075, stops: ramp(lavender, nebula, violet, 0.7) },
      { width: 0.022, stops: ramp(photon, photon, lavender, 0.95) },
    ],
  },
  light: {
    blend: 'source-over',
    bands: [
      { stops: ramp(nebula, violet, galactic, 0.8), width: 1.4 },
      { stops: ramp(violet, galactic, deep, 0.7), width: 1.25 },
      { stops: ramp(galactic, deep, deep, 0.62), width: 1.15 },
      { stops: ramp(violet, galactic, violet, 0.48), width: 1 },
      { stops: ramp(violet, violet, nebula, 0.34), width: 1.1 },
    ],
    glow: ramp(violet, galactic, deep, 1),
    glowAlpha: 0.125,
    atmosphere: [lavender, 0.34],
    star: [violet, 0.4],
    core: COLORS.deepVoid,
    halo: [violet, 0.48],
    ring: [
      { width: 0.18, stops: ramp(nebula, violet, galactic, 0.35) },
      { width: 0.07, stops: ramp(nebula, violet, galactic, 0.9) },
      { width: 0.022, stops: ramp(photon, lavender, nebula, 0.95) },
    ],
  },
};

export function rgba(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

/** Solid color at a position along a ramp; solid strokes rasterize cheaply. */
export function sample(stops: Stops, position: number): string {
  let index = 1;
  while (index < stops.length - 1 && stops[index][0] < position) index++;
  const [from, fromColor, fromAlpha] = stops[index - 1];
  const [to, toColor, toAlpha] = stops[index];
  const mix = Math.min(1, Math.max(0, (position - from) / (to - from)));
  const a = Number.parseInt(fromColor.slice(1), 16);
  const b = Number.parseInt(toColor.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - mix) + ((b >> shift) & 255) * mix);
  const alpha = fromAlpha + (toAlpha - fromAlpha) * mix;
  return `rgba(${channel(16)}, ${channel(8)}, ${channel(0)}, ${alpha})`;
}
