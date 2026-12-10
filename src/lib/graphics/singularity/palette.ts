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

export interface Palette {
  /** Disk colors from the hot inner edge to the cool outer one. */
  disk: readonly [string, string, string, string];
  atmosphere: readonly [string, number];
  core: string;
  halo: readonly [string, number];
  /** Strength of the glow around bright gas; light pages have none. */
  bloom: number;
  /** Brightness before tone mapping; dark theme only. */
  exposure: number;
}

const {
  deepCosmicPurple: deep,
  galacticPurple: galactic,
  signatureViolet: violet,
  nebulaPurple: nebula,
  starlightLavender: lavender,
  photonWhite: photon,
} = COLORS;

export const PALETTES: Record<ThemeName, Palette> = {
  dark: {
    disk: [photon, lavender, violet, deep],
    atmosphere: [galactic, 0.2],
    core: '#020104',
    halo: [violet, 0.22],
    bloom: 1.1,
    exposure: 0.9,
  },
  light: {
    disk: [nebula, violet, galactic, deep],
    atmosphere: [lavender, 0.3],
    core: COLORS.deepVoid,
    halo: [violet, 0.26],
    bloom: 0,
    exposure: 1,
  },
};

export function rgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function rgba(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}
