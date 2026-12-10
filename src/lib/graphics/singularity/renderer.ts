import { SEED } from './config';
import {
  DISK,
  layoutViewport,
  lensedDistance,
  projectDisk,
  projectUnder,
  SHADOW_RADIUS,
} from './geometry';
import { PALETTES, rgba, sample, type Stops } from './palette';
import {
  BANDS,
  BATCHES,
  createParticles,
  createRandom,
  createStars,
  type ParticleField,
  type Star,
} from './particles';
import type { Point, QualityProfile, ThemeName, Viewport } from './types';

type Layer = 'back' | 'under' | 'front';

const TAU = Math.PI * 2;
const EINSTEIN_RADIUS = 1.25;
const BATCH_ALPHA = [0.45, 0.65, 0.82, 1];
/** Steps from the approaching (bright) side to the receding side. */
const TONES = 5;

/** Brightest toward the upper left, faint underneath (screen y points down). */
const ringBrightness = (angle: number) =>
  0.28 + 0.72 * Math.pow((1 + Math.cos(angle + (3 * Math.PI) / 4)) / 2, 0.8);

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  return context;
}

/**
 * Draws the singularity back to front: cached atmosphere and far-side glow,
 * stars, far-side particles, event horizon and photon ring, then near-side
 * glow and particles. The layer order is the depth sort.
 */
export class SingularityRenderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly back = document.createElement('canvas');
  private readonly core = document.createElement('canvas');
  private readonly front = document.createElement('canvas');
  private view: Viewport = layoutViewport(1, 1);
  private ratio = 1;
  private theme: ThemeName = 'dark';
  private profile: QualityProfile;
  private field!: ParticleField;
  private stars: Star[] = [];
  private theta = new Float32Array(0);
  private sine = new Float32Array(0);
  private tone = new Uint8Array(0);
  private bandStyles: string[][] = [];
  private shimmerStyle: CanvasGradient | string = '';
  private readonly point: Point = { x: 0, y: 0 };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    profile: QualityProfile,
  ) {
    this.context = context2d(canvas);
    this.profile = profile;
    this.populate();
  }

  get particles() {
    return this.field.count;
  }

  get pixelRatio() {
    return this.ratio;
  }

  get size() {
    return { width: this.view.width, height: this.view.height };
  }

  resize(width: number, height: number, ratio: number) {
    this.view = layoutViewport(width, height);
    this.ratio = ratio;
    for (const surface of [this.canvas, this.back, this.core, this.front]) {
      surface.width = Math.max(1, Math.round(width * ratio));
      surface.height = Math.max(1, Math.round(height * ratio));
    }
    this.paint();
  }

  setTheme(theme: ThemeName) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.paint();
  }

  setProfile(profile: QualityProfile) {
    this.profile = profile;
    this.populate();
  }

  draw(time: number) {
    const { context, field } = this;
    const palette = PALETTES[this.theme];
    for (let i = 0; i < field.count; i++) {
      this.theta[i] = field.phase[i] - field.speed[i] * time;
      this.sine[i] = Math.sin(this.theta[i]);
      // Per-particle jitter dissolves the borders between tone steps.
      const side = (Math.cos(this.theta[i]) + 1) / 2;
      const jitter = ((field.phase[i] * 7.31) % 1) - 0.5;
      this.tone[i] = Math.min(
        TONES - 1,
        Math.max(0, Math.floor(side * TONES + jitter)),
      );
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    context.drawImage(this.back, 0, 0);

    context.globalCompositeOperation = palette.blend;
    this.drawStars(time);
    this.drawStreaks('back', time);
    this.drawStreaks('under', time);

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.drawImage(this.core, 0, 0);
    this.drawShimmer(time);

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = palette.blend;
    context.globalAlpha = 0.92 + 0.08 * Math.sin(time * 0.45);
    context.drawImage(this.front, 0, 0);
    this.drawStreaks('front', time);
  }

  private populate() {
    this.field = createParticles(SEED, this.profile.particles);
    this.stars = createStars(SEED + 1, this.profile.stars);
    this.theta = new Float32Array(this.field.count);
    this.sine = new Float32Array(this.field.count);
    this.tone = new Uint8Array(this.field.count);
  }

  /** Redraws the cached layers; needed only on resize, theme or tier change. */
  private paint() {
    this.paintBack();
    this.paintCore();
    this.paintFront();
    const bands = PALETTES[this.theme].bands;
    this.bandStyles = bands.map((band) =>
      Array.from({ length: TONES }, (_, tone) =>
        sample(band.stops, (tone + 0.5) / TONES),
      ),
    );
    this.shimmerStyle = this.gradient(
      this.context,
      PALETTES[this.theme].ring[2].stops,
    );
  }

  /** Pixel space centered on the singularity and rolled like the disk. */
  private orient(context: CanvasRenderingContext2D) {
    const { cx, cy } = this.view;
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.translate(cx, cy);
    context.rotate(DISK.roll);
  }

  private gradient(context: CanvasRenderingContext2D, stops: Stops) {
    const reach = DISK.outer * this.view.unit;
    const gradient = context.createLinearGradient(-reach, 0, reach, 0);
    for (const [offset, color, alpha] of stops)
      gradient.addColorStop(offset, rgba(color, alpha));
    return gradient;
  }

  private open(surface: HTMLCanvasElement) {
    const context = context2d(surface);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, surface.width, surface.height);
    context.lineCap = 'round';
    return context;
  }

  private paintBack() {
    const context = this.open(this.back);
    const { cx, cy, width, height } = this.view;
    const palette = PALETTES[this.theme];

    // An ellipse that reaches zero before the edges leaves no visible box.
    const [color, alpha] = palette.atmosphere;
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.translate(cx, cy);
    const reachX = Math.min(cx, width - cx) * 0.98;
    const reachY = Math.min(cy, height - cy) * 0.98;
    context.scale(reachX, reachY);
    const halo = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    halo.addColorStop(0, rgba(color, alpha));
    halo.addColorStop(0.45, rgba(color, alpha * 0.45));
    halo.addColorStop(0.75, rgba(color, alpha * 0.1));
    halo.addColorStop(1, rgba(color, 0));
    context.fillStyle = halo;
    context.fillRect(-1, -1, 2, 2);

    this.paintGlow(context, false);
  }

  private paintFront() {
    this.paintGlow(this.open(this.front), true);
  }

  /** Continuous luminous gas under the particles, following the same math. */
  private paintGlow(context: CanvasRenderingContext2D, near: boolean) {
    const { unit } = this.view;
    const palette = PALETTES[this.theme];
    const random = createRandom(SEED + (near ? 2 : 3));
    const rings = this.profile.glowRings;
    const span = DISK.outer - DISK.inner;
    const start = near ? 0 : Math.PI;

    this.orient(context);
    context.globalCompositeOperation = palette.blend;
    context.strokeStyle = this.gradient(context, palette.glow);

    const trace = (radius: number, width: number, alpha: number) => {
      context.lineWidth = width;
      context.globalAlpha = Math.min(1, alpha);
      context.beginPath();
      for (let step = 0; step <= 64; step++) {
        const angle = start + (step / 64) * Math.PI;
        projectDisk(radius, Math.cos(angle), Math.sin(angle), this.point);
        if (step === 0)
          context.moveTo(this.point.x * unit, this.point.y * unit);
        else context.lineTo(this.point.x * unit, this.point.y * unit);
      }
      context.stroke();
    };

    context.lineCap = 'butt';
    for (let i = 0; i < rings; i++) {
      const depth = i / (rings - 1);
      const falloff = Math.pow(1 - depth, 1.4);
      const grain = 0.4 + random() * 1.2;
      const radius = DISK.inner + span * depth;
      const strength = palette.glowAlpha * (0.18 + falloff * 1.7) * grain;
      trace(radius, unit * (4.4 / rings), strength * (34 / rings) ** 0.5);
      trace(
        DISK.inner + span * Math.pow(random(), 1.4),
        Math.max(0.6, unit * 0.012),
        palette.glowAlpha * (1.2 + falloff * 4),
      );
    }
    // Hot inner edge of the disk.
    trace(DISK.inner + 0.04, unit * 0.09, palette.glowAlpha * 4.5);

    if (!near) {
      for (let i = 0; i < 5; i++) {
        const radius = DISK.inner + i * 0.4;
        context.lineWidth = unit * (i === 0 ? 0.02 : 0.07);
        context.globalAlpha =
          palette.glowAlpha * (i === 0 ? 2.2 : 1.1 - i * 0.2);
        context.beginPath();
        for (let step = 0; step <= 48; step++) {
          const angle = Math.PI * (1.04 + (step / 48) * 0.92);
          projectUnder(radius, Math.cos(angle), Math.sin(angle), this.point);
          if (step === 0)
            context.moveTo(this.point.x * unit, this.point.y * unit);
          else context.lineTo(this.point.x * unit, this.point.y * unit);
        }
        context.stroke();
      }
    }
    context.globalAlpha = 1;
  }

  private paintCore() {
    const context = this.open(this.core);
    const { unit } = this.view;
    const palette = PALETTES[this.theme];
    const radius = SHADOW_RADIUS * unit;
    this.orient(context);

    const [haloColor, haloAlpha] = palette.halo;
    const halo = context.createRadialGradient(
      0,
      0,
      radius,
      0,
      0,
      radius * 1.55,
    );
    halo.addColorStop(0, rgba(haloColor, haloAlpha));
    halo.addColorStop(0.5, rgba(haloColor, haloAlpha * 0.45));
    halo.addColorStop(1, rgba(haloColor, 0));
    context.fillStyle = halo;
    context.beginPath();
    context.arc(0, 0, radius * 1.55, 0, TAU);
    context.arc(0, 0, radius, 0, TAU, true);
    context.fill();

    context.fillStyle = palette.core;
    context.beginPath();
    context.arc(0, 0, radius, 0, TAU);
    context.fill();

    context.globalCompositeOperation = palette.blend;
    context.lineCap = 'butt';
    const strokeRing = (distance: number, strength: number) => {
      const segments = 72;
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * TAU;
        context.globalAlpha = strength * ringBrightness(angle);
        context.beginPath();
        context.arc(0, 0, distance, angle, angle + TAU / segments);
        context.stroke();
      }
    };
    for (const ring of palette.ring) {
      context.strokeStyle = this.gradient(context, ring.stops);
      context.lineWidth = Math.max(0.7, ring.width * unit);
      strokeRing(radius * 1.035, 1);
    }
    // Faint higher-order ring just outside the photon ring.
    context.lineWidth = Math.max(0.6, unit * 0.012);
    strokeRing(radius * 1.14, 0.3);
    context.globalAlpha = 1;
  }

  /** A slow, faint brightness drift around the photon ring. */
  private drawShimmer(time: number) {
    const { context } = this;
    const { unit } = this.view;
    const palette = PALETTES[this.theme];
    this.orient(context);
    context.globalCompositeOperation = palette.blend;
    context.strokeStyle = this.shimmerStyle;
    context.lineCap = 'round';
    context.lineWidth = Math.max(0.8, unit * 0.03);
    const angle = Math.PI * 0.8 + time * 0.09;
    for (let i = 0; i < 3; i++) {
      const reach = 1.5 - i * 0.4;
      context.globalAlpha = 0.16 + 0.04 * Math.sin(time * 0.7 + i);
      context.beginPath();
      context.arc(0, 0, unit * 1.035, angle - reach, angle + reach);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  /** Background stars, displaced and stretched by the point-lens equation. */
  private drawStars(time: number) {
    const { context, view } = this;
    const [color, alpha] = PALETTES[this.theme].star;
    const reachX = view.width * 0.46;
    const reachY = view.height * 0.44;
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.translate(view.cx, view.cy);
    context.strokeStyle = color;
    context.lineCap = 'round';
    for (const star of this.stars) {
      const angle = star.angle + time * 0.006;
      const x = (Math.cos(angle) * star.distance * reachX) / view.unit;
      const y = (Math.sin(angle) * star.distance * reachY) / view.unit;
      const distance = Math.max(0.2, Math.hypot(x, y));
      const apparent = lensedDistance(distance, EINSTEIN_RADIUS);
      const radius = apparent * view.unit;
      const direction = Math.atan2(y, x);
      // Fade out well inside the canvas edge so no star marks a boundary.
      const edge = Math.max(
        Math.abs(Math.cos(direction) * radius) / reachX,
        Math.abs(Math.sin(direction) * radius) / reachY,
      );
      if (edge >= 1) continue;
      const stretch = Math.min(0.3, 0.2 / (distance * distance));
      context.globalAlpha =
        alpha *
        (1 - edge * edge) *
        (0.85 + 0.15 * Math.sin(time * 0.6 + star.phase));
      context.lineWidth = star.size;
      context.beginPath();
      context.arc(0, 0, radius, direction, direction + stretch / apparent);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  private drawStreaks(layer: Layer, time: number) {
    const { context, field, point, theta, sine, tone } = this;
    const { unit } = this.view;
    const bands = PALETTES[this.theme].bands;
    const scale = Math.max(0.65, unit / 66);
    const project = layer === 'under' ? projectUnder : projectDisk;
    const stride = layer === 'under' ? 2 : 1;
    this.orient(context);
    context.lineCap = 'butt';
    context.lineJoin = 'round';

    for (let band = 0; band < BANDS; band++) {
      context.lineWidth = bands[band].width * scale;
      for (let step = 0; step < TONES * BATCHES; step++) {
        const shade = Math.floor(step / BATCHES);
        const bucket = band * BATCHES + (step % BATCHES);
        context.strokeStyle = this.bandStyles[band][shade];
        context.globalAlpha =
          BATCH_ALPHA[step % BATCHES] * (layer === 'under' ? 0.28 : 1);
        context.beginPath();
        const end = field.buckets[bucket + 1];
        for (let i = field.buckets[bucket]; i < end; i += stride) {
          if (tone[i] !== shade) continue;
          if (layer === 'front' && sine[i] < 0) continue;
          if (layer === 'back' && sine[i] >= 0) continue;
          if (layer === 'under' && sine[i] > -0.2) continue;
          // A drifting spiral density wave reads as slow accretion flow.
          const radius =
            field.radius[i] *
            (1 +
              0.03 *
                Math.sin(
                  2 * theta[i] + 9 * Math.log(field.radius[i]) + time * 0.12,
                ));
          for (let node = 0; node <= 2; node++) {
            const angle = theta[i] + field.trail[i] * (node / 2);
            project(radius, Math.cos(angle), Math.sin(angle), point);
            if (node === 0) context.moveTo(point.x * unit, point.y * unit);
            else context.lineTo(point.x * unit, point.y * unit);
          }
        }
        context.stroke();
      }
    }
    context.globalAlpha = 1;
  }
}
