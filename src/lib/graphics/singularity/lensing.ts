/**
 * Light paths around a non-rotating (Schwarzschild) black hole, in units where
 * G = M = c = 1. The hole is spherically symmetric, so one path per impact
 * parameter serves every pixel: the shader only has to look it up.
 */

/** Light aimed closer than this is captured; it is the edge of the shadow. */
export const CRITICAL_B = 3 * Math.sqrt(3);
export const MAX_B = 28;
/** Far enough to reach the third crossing of the disk plane. */
export const MAX_PHI = 3 * Math.PI;
/** 1 / r at the event horizon. */
export const HORIZON_U = 0.5;
/** Share of the table rows spent on captured paths. */
export const ROW_SPLIT = 0.3;

/** Rows crowd around the critical value, where paths differ the most. */
export function impactFromRow(row: number): number {
  if (row < ROW_SPLIT) return CRITICAL_B * (1 - (1 - row / ROW_SPLIT) ** 2);
  const s = (row - ROW_SPLIT) / (1 - ROW_SPLIT);
  return CRITICAL_B + (MAX_B - CRITICAL_B) * s * s;
}

export function rowFromImpact(b: number): number {
  if (b < CRITICAL_B) return ROW_SPLIT * (1 - Math.sqrt(1 - b / CRITICAL_B));
  const s = Math.sqrt((b - CRITICAL_B) / (MAX_B - CRITICAL_B));
  return ROW_SPLIT + (1 - ROW_SPLIT) * s;
}

/**
 * u = 1 / r along a path, sampled evenly in the swept angle from 0 to MAX_PHI.
 * A captured path stays at the horizon and an escaped one at zero. Solves
 * u'' = -u + 3u^2 with fourth-order Runge-Kutta.
 */
export function tracePath(b: number, samples: number): Float32Array {
  const path = new Float32Array(samples);
  const steps = 4;
  const h = MAX_PHI / (samples - 1) / steps;
  const pull = (u: number) => 3 * u * u - u;
  let u = 0;
  let v = 1 / Math.max(b, 0.05);
  for (let i = 1; i < samples; i++) {
    for (let step = 0; step < steps && u < HORIZON_U && u >= 0; step++) {
      const a1 = pull(u);
      const v2 = v + (h / 2) * a1;
      const a2 = pull(u + (h / 2) * v);
      const v3 = v + (h / 2) * a2;
      const a3 = pull(u + (h / 2) * v2);
      const v4 = v + h * a3;
      const a4 = pull(u + h * v3);
      u += (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
      v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    }
    path[i] = Math.min(HORIZON_U, Math.max(0, u));
  }
  return path;
}

/** The lookup texture: one path per row. */
export function traceTable(columns: number, rows: number): Float32Array {
  const table = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++)
    table.set(
      tracePath(impactFromRow(row / (rows - 1)), columns),
      row * columns,
    );
  return table;
}
