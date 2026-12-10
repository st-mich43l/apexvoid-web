import { SEED } from './config';
import { DISK, layoutViewport } from './geometry';
import { traceTable } from './lensing';
import { createNoise, NOISE_SIZE } from './noise';
import { COLORS, PALETTES, rgb, rgba } from './palette';
import { COMPOSITE, DOWNSAMPLE, FRAGMENT, UPSAMPLE, VERTEX } from './shader';
import type { ThemeName, Viewport } from './types';

const PATH_SAMPLES = 512;
const PATHS = 384;
/** Each bloom level is half the size of the one before; the first is half. */
const BLOOM_LEVELS = 6;
/** Only light brighter than this (before tone mapping) feeds the bloom. */
const BLOOM_THRESHOLD = 0.22;

const SCENE_UNIFORMS = [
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

type Uniforms<T extends readonly string[]> = Record<
  T[number],
  WebGLUniformLocation | null
>;

interface Program<T extends readonly string[]> {
  program: WebGLProgram;
  uniforms: Uniforms<T>;
}

interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

const DOWN_UNIFORMS = ['uSource', 'uTexel', 'uThreshold'] as const;
const UP_UNIFORMS = ['uSource', 'uTexel', 'uTarget'] as const;
const COMPOSITE_UNIFORMS = [
  'uScene',
  'uBloom',
  'uSize',
  'uBloomStrength',
  'uExposure',
  'uLight',
  'uTint',
  'uCore',
] as const;

/** Texture units, fixed for the life of the context. */
const UNIT = { paths: 0, noise: 1, source: 2, scene: 3, bloom: 4 } as const;

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  return context;
}

/**
 * Draws the singularity: a cached atmosphere, then the shader's lensed disk
 * and shadow. In the dark theme the shader renders unbounded light into a
 * floating-point target, which a blur chain turns into bloom before tone
 * mapping. Everything renders off screen so that the visible canvas stays an
 * ordinary 2D one.
 */
export class SingularityRenderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly surface = document.createElement('canvas');
  private readonly atmosphere = document.createElement('canvas');
  private readonly gl: WebGL2RenderingContext;
  private readonly noise = createNoise(SEED);
  private readonly paths = traceTable(PATH_SAMPLES, PATHS);
  private scene!: Program<typeof SCENE_UNIFORMS>;
  private down!: Program<typeof DOWN_UNIFORMS>;
  private up!: Program<typeof UP_UNIFORMS>;
  private composite!: Program<typeof COMPOSITE_UNIFORMS>;
  private targets: { scene: Target; bloom: Target[] } | null = null;
  private floatTargets = false;
  private view: Viewport = layoutViewport(1, 1);
  private ratio = 1;
  private theme: ThemeName = 'dark';

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = context2d(canvas);
    const gl = this.surface.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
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
    this.releaseTargets();
    this.paintAtmosphere();
  }

  setTheme(theme: ThemeName) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.paintAtmosphere();
  }

  draw(time: number) {
    const { context, gl, view, ratio } = this;
    const palette = PALETTES[this.theme];
    const { width, height } = this.canvas;
    const targets = this.ensureTargets(width, height);
    const light = this.theme === 'light';

    // 1. The scene, into the floating-point target.
    const scene = this.scene.uniforms;
    gl.useProgram(this.scene.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.scene.framebuffer);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.uniform2f(scene.uCenter, view.cx * ratio, height - view.cy * ratio);
    gl.uniform1f(scene.uScale, view.unit * ratio);
    gl.uniform1f(scene.uTime, time);
    gl.uniform1f(scene.uLight, light ? 1 : 0);
    gl.uniform3fv(scene.uDisk, palette.disk.flatMap(rgb));
    gl.uniform3fv(scene.uCore, rgb(palette.core));
    const [halo, haloAlpha] = palette.halo;
    gl.uniform4f(scene.uHalo, ...rgb(halo), haloAlpha);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. Bloom: blur down a chain of half-size levels, then add back up.
    if (palette.bloom > 0) this.blur(targets);

    // 3. Tone mapping and compositing onto the visible surface.
    const post = this.composite.uniforms;
    gl.useProgram(this.composite.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0 + UNIT.scene);
    gl.bindTexture(gl.TEXTURE_2D, targets.scene.texture);
    gl.activeTexture(gl.TEXTURE0 + UNIT.bloom);
    gl.bindTexture(gl.TEXTURE_2D, targets.bloom[0].texture);
    gl.uniform2f(post.uSize, width, height);
    gl.uniform1f(post.uBloomStrength, palette.bloom);
    gl.uniform1f(post.uExposure, palette.exposure);
    gl.uniform1f(post.uLight, light ? 1 : 0);
    gl.uniform3fv(post.uTint, rgb(COLORS.starlightLavender));
    gl.uniform3fv(post.uCore, rgb(palette.core));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    context.drawImage(this.atmosphere, 0, 0);
    context.drawImage(this.surface, 0, 0);
  }

  private blur(targets: { scene: Target; bloom: Target[] }) {
    const { gl } = this;
    const levels = targets.bloom;
    gl.useProgram(this.down.program);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0 + UNIT.source);
    let source = targets.scene;
    levels.forEach((level, index) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, level.framebuffer);
      gl.viewport(0, 0, level.width, level.height);
      gl.bindTexture(gl.TEXTURE_2D, source.texture);
      gl.uniform2f(
        this.down.uniforms.uTexel,
        1 / source.width,
        1 / source.height,
      );
      gl.uniform1f(
        this.down.uniforms.uThreshold,
        index === 0 ? BLOOM_THRESHOLD : 0,
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      source = level;
    });

    gl.useProgram(this.up.program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = levels.length - 1; i > 0; i--) {
      const from = levels[i];
      const to = levels[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.framebuffer);
      gl.viewport(0, 0, to.width, to.height);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.uniform2f(this.up.uniforms.uTexel, 1 / from.width, 1 / from.height);
      gl.uniform2f(this.up.uniforms.uTarget, to.width, to.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
  }

  private createTarget(width: number, height: number): Target {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + UNIT.source);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (this.floatTargets)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA16F,
        width,
        height,
        0,
        gl.RGBA,
        gl.HALF_FLOAT,
        null,
      );
    else
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        width,
        height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    return { texture, framebuffer, width, height };
  }

  private ensureTargets(width: number, height: number) {
    const current = this.targets;
    if (
      current &&
      current.scene.width === width &&
      current.scene.height === height
    )
      return current;
    this.releaseTargets();
    const scene = this.createTarget(width, height);
    const bloom: Target[] = [];
    let w = width;
    let h = height;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      bloom.push(this.createTarget(w, h));
    }
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    return (this.targets = { scene, bloom });
  }

  private releaseTargets() {
    const { gl, targets } = this;
    if (!targets) return;
    for (const target of [targets.scene, ...targets.bloom]) {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.framebuffer);
    }
    this.targets = null;
  }

  private link<T extends readonly string[]>(
    fragment: string,
    names: T,
  ): Program<T> {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(
        `The singularity shader did not link: ${gl.getProgramInfoLog(program) ?? ''}`,
      );
    const uniforms = Object.fromEntries(
      names.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as Uniforms<T>;
    return { program, uniforms };
  }

  /** Compiles the shaders and uploads the path table and the noise. */
  private build() {
    const { gl } = this;
    // A restored context has none of the old objects.
    this.targets = null;
    this.floatTargets = !!gl.getExtension('EXT_color_buffer_float');
    this.scene = this.link(FRAGMENT, SCENE_UNIFORMS);
    this.down = this.link(DOWNSAMPLE, DOWN_UNIFORMS);
    this.up = this.link(UPSAMPLE, UP_UNIFORMS);
    this.composite = this.link(COMPOSITE, COMPOSITE_UNIFORMS);

    gl.useProgram(this.scene.program);
    gl.uniform1i(this.scene.uniforms.uPaths, UNIT.paths);
    gl.uniform1i(this.scene.uniforms.uNoise, UNIT.noise);
    gl.useProgram(this.down.program);
    gl.uniform1i(this.down.uniforms.uSource, UNIT.source);
    gl.useProgram(this.up.program);
    gl.uniform1i(this.up.uniforms.uSource, UNIT.source);
    gl.useProgram(this.composite.program);
    gl.uniform1i(this.composite.uniforms.uScene, UNIT.scene);
    gl.uniform1i(this.composite.uniforms.uBloom, UNIT.bloom);

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const texture = (unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };

    texture(UNIT.paths);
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

    // Wraps in both directions; mipmaps keep distant filaments from sparkling.
    texture(UNIT.noise);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RG8,
      NOISE_SIZE,
      NOISE_SIZE,
      0,
      gl.RG,
      gl.UNSIGNED_BYTE,
      this.noise,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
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
