/**
 * The universe behind the hero: linked stars and distant dust that drift,
 * bend around the black hole and react to the cursor.
 */
import { lensedDistance } from './geometry';
import { COLORS, rgba } from './palette';
import { createRandom } from './particles';
import type { ThemeName } from './types';

export interface SkyStar {
  /** Position as a fraction of the sky. */
  x: number;
  y: number;
  /** Fractions of the sky per second, so resizing never relocates a star. */
  vx: number;
  vy: number;
  /** 0 is far away, 1 is near; scales parallax. */
  depth: number;
  size: number;
  phase: number;
}

export interface Sky {
  /** Bright stars that form constellations. */
  nodes: SkyStar[];
  /** Tiny distant stars that never link. */
  dust: SkyStar[];
}

export interface Pointer {
  /** Cursor position in sky pixels. */
  x: number;
  y: number;
  /** Offset from the sky center, -1 to 1. */
  nx: number;
  ny: number;
  strength: number;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SkyScene {
  hole: { x: number; y: number; unit: number };
  /** Text region where stars are dimmed to protect contrast. */
  quiet: Rect | null;
}

const TAU = Math.PI * 2;
const REFERENCE_WIDTH = 1440;
const REFERENCE_HEIGHT = 800;
/** Distant stars per linked star. */
const DUST_RATIO = 5;
export const CURSOR_REACH = 190;
/** Enough brightness steps that a fading link never visibly jumps. */
const LEVELS = 16;

const palettes = {
  dark: {
    star: COLORS.photonWhite,
    dust: COLORS.starlightLavender,
    link: rgba(COLORS.nebulaPurple, 1),
    cursor: COLORS.starlightLavender,
    linkAlpha: 0.3,
    dustAlpha: 0.5,
  },
  light: {
    star: COLORS.galacticPurple,
    dust: COLORS.signatureViolet,
    link: rgba(COLORS.signatureViolet, 1),
    cursor: COLORS.galacticPurple,
    linkAlpha: 0.23,
    dustAlpha: 0.34,
  },
} as const;

export function nodeCount(base: number, width: number, height: number) {
  const scale = (width * height) / (REFERENCE_WIDTH * REFERENCE_HEIGHT);
  return Math.round(base * Math.min(1.5, Math.max(0.6, scale)));
}

export function createSky(seed: number, count: number): Sky {
  const make = (random: () => number, small: boolean): SkyStar => {
    const depth = small ? 0.1 + random() * 0.25 : 0.4 + random() * 0.6;
    const heading = random() * TAU;
    const speed = (small ? 1.5 : 7) * depth;
    return {
      x: random(),
      y: random(),
      vx: (Math.cos(heading) * speed) / REFERENCE_WIDTH,
      vy: (Math.sin(heading) * speed) / REFERENCE_HEIGHT,
      depth,
      size: small ? 0.5 + random() * 0.7 : 0.8 + random() * random() * 1.8,
      phase: random() * TAU,
    };
  };
  // Separate streams: changing the count keeps the existing stars in place.
  const near = createRandom(seed);
  const far = createRandom(seed + 101);
  return {
    nodes: Array.from({ length: count }, () => make(near, false)),
    dust: Array.from({ length: count * DUST_RATIO }, () => make(far, true)),
  };
}

const fraction = (value: number) => value - Math.floor(value);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export class StarfieldRenderer {
  private readonly context: CanvasRenderingContext2D;
  /** Soft round glow, painted once per theme. */
  private readonly glow = document.createElement('canvas');
  private width = 1;
  private height = 1;
  private ratio = 1;
  private theme: ThemeName = 'dark';
  private base = 0;
  private sky: Sky = { nodes: [], dust: [] };
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private light = new Float32Array(0);
  private scene: SkyScene = { hole: { x: 0, y: 0, unit: 1 }, quiet: null };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly seed: number,
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is unavailable');
    this.context = context;
    this.paintGlow();
  }

  get stars() {
    return this.sky.nodes.length;
  }

  resize(width: number, height: number, ratio: number, base: number) {
    this.width = width;
    this.height = height;
    this.ratio = ratio;
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    const count = nodeCount(base, width, height);
    if (count !== this.sky.nodes.length || base !== this.base) {
      this.base = base;
      this.sky = createSky(this.seed, count);
      this.x = new Float32Array(count);
      this.y = new Float32Array(count);
      this.light = new Float32Array(count);
    }
  }

  setScene(scene: SkyScene) {
    this.scene = scene;
  }

  setTheme(theme: ThemeName) {
    this.theme = theme;
    this.paintGlow();
  }

  private paintGlow() {
    this.glow.width = this.glow.height = 32;
    const context = this.glow.getContext('2d');
    if (!context) return;
    const color = palettes[this.theme].dust;
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, rgba(color, 0.55));
    gradient.addColorStop(0.4, rgba(color, 0.14));
    gradient.addColorStop(1, rgba(color, 0));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
  }

  draw(time: number, pointer: Pointer) {
    const { context } = this;
    const palette = palettes[this.theme];
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);

    context.fillStyle = palette.dust;
    for (const star of this.sky.dust) {
      const [x, y, light] = this.place(star, time, pointer);
      if (light <= 0) continue;
      context.globalAlpha = light * palette.dustAlpha;
      context.fillRect(x, y, star.size, star.size);
    }

    this.sky.nodes.forEach((star, i) => {
      const [x, y, light] = this.place(star, time, pointer);
      this.x[i] = x;
      this.y[i] = y;
      this.light[i] = light;
    });
    this.drawLinks(palette);
    this.drawCursorLinks(palette, pointer);

    context.fillStyle = palette.star;
    this.sky.nodes.forEach((star, i) => {
      if (this.light[i] <= 0) return;
      const twinkle = 0.8 + 0.2 * Math.sin(time * 0.9 + star.phase);
      const alpha = this.light[i] * twinkle * (0.35 + 0.55 * star.depth);
      context.globalAlpha = alpha;
      context.beginPath();
      context.arc(this.x[i], this.y[i], star.size, 0, TAU);
      context.fill();
      if (star.size < 1.9) return;
      // A soft halo on the few brightest stars.
      const reach = star.size * 6;
      context.drawImage(
        this.glow,
        this.x[i] - reach,
        this.y[i] - reach,
        reach * 2,
        reach * 2,
      );
    });
    context.globalAlpha = 1;
  }

  /** Screen position and brightness of one star. */
  private place(star: SkyStar, time: number, pointer: Pointer) {
    const { width, height } = this;
    const { hole, quiet } = this.scene;
    let x = fraction(star.x + star.vx * time) * width;
    let y = fraction(star.y + star.vy * time) * height;
    // Fade at the borders hides wrapping and leaves no box edge.
    let light = clamp(Math.min(x, width - x, y, height - y) / 56);

    x -= pointer.nx * star.depth * 26 * pointer.strength;
    y -= pointer.ny * star.depth * 18 * pointer.strength;

    const dx = x - hole.x;
    const dy = y - hole.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const apparent = lensedDistance(distance / hole.unit) * hole.unit;
    x = hole.x + (dx / distance) * apparent;
    y = hole.y + (dy / distance) * apparent;

    const toCursor = Math.hypot(pointer.x - x, pointer.y - y);
    if (toCursor < CURSOR_REACH) {
      const pull =
        (1 - toCursor / CURSOR_REACH) * 0.22 * star.depth * pointer.strength;
      x += (pointer.x - x) * pull;
      y += (pointer.y - y) * pull;
    }

    if (quiet) {
      const outside = Math.max(
        quiet.left - x,
        x - quiet.right,
        quiet.top - y,
        y - quiet.bottom,
      );
      light *= 0.28 + 0.72 * clamp(outside / 70);
    }
    return [x, y, light] as const;
  }

  private drawLinks(palette: (typeof palettes)[ThemeName]) {
    const { context, x, y, light } = this;
    const reach = Math.min(112, Math.max(62, this.width * 0.075));
    const paths = Array.from({ length: LEVELS }, () => new Path2D());
    for (let i = 0; i < x.length; i++)
      for (let j = i + 1; j < x.length; j++) {
        const dx = x[i] - x[j];
        const dy = y[i] - y[j];
        const squared = dx * dx + dy * dy;
        if (squared >= reach * reach) continue;
        const strength =
          (1 - Math.sqrt(squared) / reach) * Math.min(light[i], light[j]);
        if (strength < 0.01) continue;
        const path = paths[Math.min(LEVELS - 1, Math.floor(strength * LEVELS))];
        path.moveTo(x[i], y[i]);
        path.lineTo(x[j], y[j]);
      }
    context.strokeStyle = palette.link;
    context.lineWidth = 0.7;
    paths.forEach((path, level) => {
      context.globalAlpha = (palette.linkAlpha * (level + 1)) / LEVELS;
      context.stroke(path);
    });
  }

  private drawCursorLinks(
    palette: (typeof palettes)[ThemeName],
    pointer: Pointer,
  ) {
    if (pointer.strength < 0.02) return;
    const { context, x, y, light } = this;
    context.strokeStyle = palette.cursor;
    context.lineWidth = 0.9;
    for (let i = 0; i < x.length; i++) {
      const distance = Math.hypot(pointer.x - x[i], pointer.y - y[i]);
      if (distance >= CURSOR_REACH) continue;
      context.globalAlpha =
        (1 - distance / CURSOR_REACH) * light[i] * pointer.strength * 0.7;
      context.beginPath();
      context.moveTo(pointer.x, pointer.y);
      context.lineTo(x[i], y[i]);
      context.stroke();
    }
  }
}
