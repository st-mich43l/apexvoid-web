export type ThemeName = 'dark' | 'light';
export type QualityTier = 'high' | 'balanced' | 'low';
export type MotionState = 'running' | 'paused' | 'static';

export interface QualityProfile {
  tier: QualityTier;
  /** Linked stars in a 1440 x 800 sky; scaled by the actual area. */
  stars: number;
  /** Upper bound for the backing-store pixel ratio. */
  dprCap: number;
  fps: number;
  /** Most steps marched through each pass of a light path across the disk. */
  march: number;
  /** Subsamples per pixel of the geometry pass: 1, 2 or 4. */
  samples: 1 | 2 | 4;
  /** Size of the geometry buffer relative to the canvas. */
  volumeScale: number;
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
  /** Current target rate; lower than the profile's on slow devices. */
  fps: number;
  theme: ThemeName;
  stars: number;
  /** 0 to 1: how strongly the cursor is acting on the scene. */
  pointer: number;
  width: number;
  height: number;
  dpr: number;
}
