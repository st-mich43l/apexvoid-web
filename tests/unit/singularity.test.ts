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
  orbitalSpeed,
  projectDisk,
  projectUnder,
  SHADOW_RADIUS,
} from '../../src/lib/graphics/singularity/geometry';
import { resolveMotion } from '../../src/lib/graphics/singularity/lifecycle';
import {
  BANDS,
  BATCHES,
  createParticles,
} from '../../src/lib/graphics/singularity/particles';
import {
  createSky,
  nodeCount,
} from '../../src/lib/graphics/singularity/starfield';

const project = (radius: number, angle: number) =>
  projectDisk(radius, Math.cos(angle), Math.sin(angle), { x: 0, y: 0 });
const radii = [DISK.inner, 2, 2.7, 3.4, DISK.outer];

describe('singularity geometry', () => {
  it('never places far-side light inside the event horizon', () => {
    for (const radius of radii)
      for (let step = 1; step < 180; step++) {
        const angle = Math.PI + (step * Math.PI) / 180;
        const point = project(radius, angle);
        expect(Math.hypot(point.x, point.y)).toBeGreaterThan(SHADOW_RADIUS);
        expect(point.y).toBeLessThanOrEqual(1e-9);
        const under = projectUnder(radius, Math.cos(angle), Math.sin(angle), {
          x: 0,
          y: 0,
        });
        expect(Math.hypot(under.x, under.y)).toBeGreaterThan(SHADOW_RADIUS);
      }
  });
  it('joins the near and far halves of the disk without a gap', () => {
    for (const radius of radii)
      for (const side of [0, Math.PI]) {
        const near = project(radius, side + (side ? -1e-4 : 1e-4));
        const far = project(radius, side + (side ? 1e-4 : -1e-4));
        expect(Math.hypot(near.x - far.x, near.y - far.y)).toBeLessThan(0.01);
      }
  });
  it('lifts far-side light above the flat disk', () => {
    const top = project(DISK.outer, (3 * Math.PI) / 2);
    expect(-top.y).toBeGreaterThan(DISK.outer * DISK.flatten);
  });
  it('orbits faster near the horizon', () => {
    expect(orbitalSpeed(DISK.inner)).toBeGreaterThan(orbitalSpeed(DISK.outer));
  });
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
      expect(DISK.outer * view.unit).toBeLessThan(width / 2);
      expect(view.unit * 5.6).toBeLessThanOrEqual(height + 1e-9);
    }
  });
});

describe('singularity particles', () => {
  it('is reproducible for a given seed', () => {
    expect(createParticles(7, 500)).toEqual(createParticles(7, 500));
    expect(createParticles(7, 500).phase).not.toEqual(
      createParticles(8, 500).phase,
    );
  });
  it('fills every draw bucket contiguously within the disk', () => {
    const field = createParticles(1, 2000);
    expect(field.buckets).toHaveLength(BANDS * BATCHES + 1);
    expect(field.buckets[BANDS * BATCHES]).toBe(2000);
    for (const radius of field.radius) {
      expect(radius).toBeGreaterThanOrEqual(DISK.inner);
      expect(radius).toBeLessThanOrEqual(DISK.outer + 0.31);
    }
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
    expect(pixelRatio(3, PROFILES.high.dprCap, 600, 450)).toBe(1.5);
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
