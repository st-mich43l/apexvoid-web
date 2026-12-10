import { SEED } from './config';
import { DISK, layoutViewport } from './geometry';
import { traceTable } from './lensing';
import { createNoise, NOISE_SIZE } from './noise';
import { PALETTES, rgb, rgba } from './palette';
import { FRAGMENT, VERTEX } from './shader';
import type { ThemeName, Viewport } from './types';

const PATH_SAMPLES = 512;
const PATHS = 384;
/** Each bloom level is half the size of the one before it. */
const BLOOM_LEVELS = 4;

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  return context;
}

const UNIFORMS = [
  'uSize',
  'uCenter',
  'uScale',
  'uTime',
  'uLight',
  'uDisk',
  'uCore',
  'uHalo',
  'uPaths',
  'uNoise',
] as const;

/**
 * Draws the singularity: a cached atmosphere, then the shader's lensed disk
 * and shadow, then a soft bloom. The shader renders off screen so that the
 * visible canvas stays an ordinary 2D one.
 */
export class SingularityRenderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly surface = document.createElement('canvas');
  private readonly atmosphere = document.createElement('canvas');
  private readonly bloom = Array.from({ length: BLOOM_LEVELS }, () =>
    document.createElement('canvas'),
  );
  private readonly gl: WebGL2RenderingContext;
  private readonly noise = createNoise(SEED);
  private readonly paths = traceTable(PATH_SAMPLES, PATHS);
  private uniforms!: Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;
  private view: Viewport = layoutViewport(1, 1);
  private ratio = 1;
  private theme: ThemeName = 'dark';

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = context2d(canvas);
    const gl = this.surface.getContext('webgl2', { antialias: false });
    if (!gl) throw new Error('WebGL 2 is unavailable');
    this.gl = gl;
    this.build();
    // A lost context comes back empty; the next frame draws normally again.
    this.surface.addEventListener('webglcontextlost', (event) =>
      event.preventDefault(),
    );
    this.surface.addEventListener('webglcontextrestored', () => this.build());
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
    for (const surface of [this.canvas, this.surface, this.atmosphere]) {
      surface.width = Math.max(1, Math.round(width * ratio));
      surface.height = Math.max(1, Math.round(height * ratio));
    }
    let { width: w, height: h } = this.canvas;
    for (const level of this.bloom) {
      level.width = w = Math.max(1, Math.round(w / 2));
      level.height = h = Math.max(1, Math.round(h / 2));
    }
    this.paintAtmosphere();
  }

  setTheme(theme: ThemeName) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.paintAtmosphere();
  }

  draw(time: number) {
    const { context, gl, uniforms, view, ratio } = this;
    const palette = PALETTES[this.theme];
    const { width, height } = this.canvas;

    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniforms.uSize, width, height);
    gl.uniform2f(uniforms.uCenter, view.cx * ratio, height - view.cy * ratio);
    gl.uniform1f(uniforms.uScale, view.unit * ratio);
    gl.uniform1f(uniforms.uTime, time);
    gl.uniform1f(uniforms.uLight, this.theme === 'light' ? 1 : 0);
    gl.uniform3fv(uniforms.uDisk, palette.disk.flatMap(rgb));
    gl.uniform3fv(uniforms.uCore, rgb(palette.core));
    const [halo, haloAlpha] = palette.halo;
    gl.uniform4f(uniforms.uHalo, ...rgb(halo), haloAlpha);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    context.drawImage(this.atmosphere, 0, 0);
    context.drawImage(this.surface, 0, 0);
    if (palette.bloom) this.glow(palette.bloom);
  }

  /** Halving repeatedly and scaling back up is a cheap, even blur. */
  private glow(strength: number) {
    let source = this.surface;
    for (const level of this.bloom) {
      const target = context2d(level);
      target.globalCompositeOperation = 'copy';
      target.drawImage(source, 0, 0, level.width, level.height);
      source = level;
    }
    const { context } = this;
    const { width, height } = this.canvas;
    context.globalCompositeOperation = 'lighter';
    context.imageSmoothingQuality = 'high';
    for (const level of this.bloom.slice(1)) {
      context.globalAlpha = strength;
      context.drawImage(level, 0, 0, width, height);
    }
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
  }

  /** Compiles the shader and uploads the path table and the noise. */
  private build() {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error('The singularity shader did not link');
    gl.useProgram(program);
    this.uniforms = Object.fromEntries(
      UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as SingularityRenderer['uniforms'];

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const texture = (unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };

    texture(0);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R16F,
      PATH_SAMPLES,
      PATHS,
      0,
      gl.RED,
      gl.FLOAT,
      this.paths,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.uniforms.uPaths, 0);

    // Wraps in both directions; mipmaps keep distant filaments from sparkling.
    texture(1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      NOISE_SIZE,
      NOISE_SIZE,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      this.noise,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.uniform1i(this.uniforms.uNoise, 1);
  }

  /** The nebula behind the disk; redrawn only on resize or theme change. */
  private paintAtmosphere() {
    const context = context2d(this.atmosphere);
    const { cx, cy, width, height, unit } = this.view;
    const [color, alpha] = PALETTES[this.theme].atmosphere;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.atmosphere.width, this.atmosphere.height);
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.translate(cx, cy);
    context.rotate(DISK.roll);
    // An ellipse that reaches zero before the edges leaves no visible box.
    const reachX = Math.min(Math.min(cx, width - cx), unit * 4.2) * 0.96;
    const reachY = Math.min(Math.min(cy, height - cy) * 0.8, unit * 2.4);
    context.scale(reachX, reachY);
    const halo = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    halo.addColorStop(0, rgba(color, alpha));
    halo.addColorStop(0.45, rgba(color, alpha * 0.45));
    halo.addColorStop(0.75, rgba(color, alpha * 0.1));
    halo.addColorStop(1, rgba(color, 0));
    context.fillStyle = halo;
    context.fillRect(-1, -1, 2, 2);
  }
}
