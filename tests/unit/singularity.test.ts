import { describe, expect, it } from 'vitest';
import {
  chooseTier,
  MAX_PIXELS,
  missesBudget,
  pixelRatio,
  PROFILES,
  slowerRate,
} from '../../src/lib/graphics/singularity/config';
import {
  DISK,
  layoutViewport,
  lensedDistance,
} from '../../src/lib/graphics/singularity/geometry';
import {
  CRITICAL_B,
  HORIZON_U,
  impactFromRow,
  MAX_B,
  MAX_PHI,
  rowFromImpact,
  tracePath,
} from '../../src/lib/graphics/singularity/lensing';
import { createNoise } from '../../src/lib/graphics/singularity/noise';
import { resolveMotion } from '../../src/lib/graphics/singularity/lifecycle';
import {
  createSky,
  nodeCount,
} from '../../src/lib/graphics/singularity/starfield';

describe('light around the black hole', () => {
  const samples = 512;
  const step = MAX_PHI / (samples - 1);

  it('captures light aimed inside the critical radius', () => {
    for (const b of [0, 1, CRITICAL_B - 0.1])
      expect(tracePath(b, samples).at(-1)).toBeCloseTo(HORIZON_U);
  });
  it('lets light aimed outside it escape again', () => {
    for (const b of [CRITICAL_B + 0.2, 9, MAX_B]) {
      const path = tracePath(b, samples);
      expect(path.at(-1)).toBe(0);
      expect(Math.max(...path)).toBeLessThan(1 / 3);
    }
  });
  it('bends distant light by the weak-field deflection', () => {
    const b = 40;
    const path = tracePath(b, samples);
    const out = path.findIndex((u, i) => i > 0 && u === 0);
    const expected = Math.PI + 4 / b + (15 * Math.PI) / 4 / b ** 2;
    expect(Math.abs(out * step - expected)).toBeLessThan(2 * step);
  });
  it('maps table rows to impact parameters and back', () => {
    let previous = -1;
    for (let i = 0; i <= 100; i++) {
      const b = impactFromRow(i / 100);
      expect(b).toBeGreaterThan(previous);
      expect(rowFromImpact(b)).toBeCloseTo(i / 100, 5);
      previous = b;
    }
    expect(previous).toBeCloseTo(MAX_B);
  });
});

describe('singularity layout', () => {
  it('bends the background smoothly, without flinging central stars', () => {
    expect(lensedDistance(0)).toBe(0);
    let previous = 0;
    for (let step = 1; step <= 600; step++) {
      const next = lensedDistance(step / 100);
      // Always outward, and never more than 1.5 times the star's own speed.
      expect(next).toBeGreaterThan(previous);
      expect(next - previous).toBeLessThan(0.015);
      previous = next;
    }
  });
  it('fits the disk inside the viewport at any aspect ratio', () => {
    for (const [width, height] of [
      [280, 210],
      [616, 462],
      [900, 300],
    ]) {
      const view = layoutViewport(width, height);
      // The disk lies on a diagonal, so both extents count.
      const reach = (DISK.outer / CRITICAL_B) * view.unit;
      expect(reach * Math.cos(DISK.roll)).toBeLessThan(width / 2);
      expect(reach * Math.abs(Math.sin(DISK.roll))).toBeLessThan(
        height - view.cy,
      );
      expect(view.unit * 5.6).toBeLessThanOrEqual(height + 1e-9);
    }
  });
});

describe('disk gas', () => {
  it('is reproducible for a given seed', () => {
    expect(createNoise(7, 64)).toEqual(createNoise(7, 64));
    expect(createNoise(7, 64)).not.toEqual(createNoise(8, 64));
  });
});

describe('singularity quality and motion', () => {
  const desktop = {
    width: 1440,
    cores: 8,
    memory: 8,
    coarsePointer: false,
    saveData: false,
  };
  it('matches the quality tier to the device', () => {
    expect(chooseTier(desktop)).toBe('high');
    expect(chooseTier({ ...desktop, width: 390 })).toBe('balanced');
    expect(chooseTier({ ...desktop, coarsePointer: true })).toBe('balanced');
    expect(chooseTier({ ...desktop, memory: 2 })).toBe('low');
    expect(chooseTier({ ...desktop, saveData: true })).toBe('low');
  });
  it('lowers the rate only when frames are being dropped', () => {
    expect(missesBudget(17, PROFILES.high.fps)).toBe(false);
    expect(missesBudget(21, PROFILES.high.fps)).toBe(true);
    expect(slowerRate(60)).toBe(30);
    expect(slowerRate(30)).toBe(20);
  });
  it('caps the backing store', () => {
    expect(pixelRatio(3, PROFILES.high.dprCap, 600, 450)).toBe(2);
    const ratio = pixelRatio(3, 3, 1200, 900);
    expect(1200 * 900 * ratio * ratio).toBeLessThanOrEqual(MAX_PIXELS + 1);
  });
  it('animates only when visible, on screen and wanted', () => {
    const visible = {
      pageVisible: true,
      onScreen: true,
      reducedMotion: false,
      userPaused: false,
    };
    expect(resolveMotion(visible)).toBe('running');
    expect(resolveMotion({ ...visible, onScreen: false })).toBe('paused');
    expect(resolveMotion({ ...visible, pageVisible: false })).toBe('paused');
    expect(resolveMotion({ ...visible, reducedMotion: true })).toBe('static');
    expect(resolveMotion({ ...visible, userPaused: true })).toBe('static');
  });
});

describe('star field', () => {
  it('is reproducible, with distant stars slower than near ones', () => {
    const sky = createSky(3, 40);
    expect(sky).toEqual(createSky(3, 40));
    expect(sky.nodes).toHaveLength(40);
    expect(sky.dust).toHaveLength(200);
    const nearest = Math.min(...sky.nodes.map((star) => star.depth));
    for (const star of sky.dust) expect(star.depth).toBeLessThan(nearest);
  });
  it('scales star count with the sky area, within limits', () => {
    expect(nodeCount(260, 1440, 800)).toBe(260);
    expect(nodeCount(170, 390, 790)).toBe(102);
    expect(nodeCount(260, 3000, 2000)).toBe(390);
  });
  it('keeps existing stars when the count changes', () => {
    const small = createSky(3, 40);
    const large = createSky(3, 60);
    expect(large.nodes.slice(0, 40)).toEqual(small.nodes);
    expect(large.dust.slice(0, 200)).toEqual(small.dust);
  });
});
