export type ThemeName = 'dark' | 'light';
export type QualityTier = 'high' | 'balanced' | 'low';
export type MotionState = 'running' | 'paused' | 'static';

export interface QualityProfile {
  tier: QualityTier;
  particles: number;
  stars: number;
  /** Concentric strokes that build the cached disk glow. */
  glowRings: number;
  /** Upper bound for the backing-store pixel ratio. */
  dprCap: number;
  fps: number;
}

export interface DeviceHints {
  width: number;
  cores: number;
  memory?: number;
  coarsePointer: boolean;
  saveData: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Viewport {
  width: number;
  height: number;
  cx: number;
  cy: number;
  /** Pixel length of one event horizon radius. */
  unit: number;
}

export interface RendererStats {
  state: MotionState;
  frames: number;
  time: number;
  tier: QualityTier;
  theme: ThemeName;
  particles: number;
  width: number;
  height: number;
  dpr: number;
}
