import { PROFILES, SEED } from './config';
import { buildChroma, buildProfile, CHROMA_SIZE, PROFILE_SIZE } from './disk';
import { DISK, layoutViewport } from './geometry';
import { traceTable } from './lensing';
import { createNoise, NOISE_SIZE } from './noise';
import { ACTIVE_PALETTE, INK, LOOKS, palette, rgb } from './palette';
import {
  COMPOSITE,
  DOWNSAMPLE,
  GAP_STOPS,
  PREFILTER,
  SHADE,
  TRACE,
  UPSAMPLE,
  VERTEX,
} from './shader';
import type { QualityProfile, ThemeName, Viewport } from './types';

const PATH_SAMPLES = 512;
const PATHS = 384;
/** Each bloom level is half the size of the one before; the first is half. */
const BLOOM_LEVELS = 5;
/** Only light brighter than this, the core of the ring, feeds the bloom. */
const BLOOM_THRESHOLD = 0.5;
/**
 * Subsample offsets in pixels, laid out along and across the disk. The band's
 * edges are long straight lines at the disk's roll, so the samples are spaced
 * evenly across them.
 */
function jitter(samples: 1 | 2 | 4): readonly (readonly [number, number])[] {
  const places: readonly (readonly [number, number])[] =
    samples === 4
      ? [
          [-0.125, -0.375],
          [0.375, -0.125],
          [-0.375, 0.125],
          [0.125, 0.375],
        ]
      : samples === 2
        ? [
            [-0.25, -0.25],
            [0.25, 0.25],
          ]
        : [[0, 0]];
  // The canvas rolls clockwise from the top; shader pixels count from below.
  const cos = Math.cos(-DISK.roll);
  const sin = Math.sin(-DISK.roll);
  return places.map(([along, across]) => [
    along * cos - across * sin,
    along * sin + across * cos,
  ]);
}

const UNIFORMS = {
  trace: [
    'uCenter',
    'uScale',
    'uJitter',
    'uWeight',
    'uSlice',
    'uSteps',
    'uPaths',
    'uProfile',
  ],
  prefilter: ['uOuter', 'uShape'],
  shade: [
    'uInner',
    'uOuter',
    'uShape',
    'uPlace',
    'uSpread',
    'uChroma',
    'uNoise',
    'uSize',
    'uCenter',
    'uScale',
    'uTime',
    'uWarm',
    'uSlate',
    'uDusk',
  ],
  down: ['uSource', 'uTexel', 'uThreshold'],
  up: ['uSource', 'uTexel', 'uTarget'],
  composite: [
    'uScene',
    'uBloom',
    'uInner',
    'uOuter',
    'uSize',
    'uCenter',
    'uScale',
    'uBloomStrength',
    'uExposure',
    'uLight',
    'uGap',
    'uRing',
    'uHalo',
    'uInk',
    'uShadowInk',
  ],
} as const;

type Name = keyof typeof UNIFORMS;

interface Program<K extends Name> {
  program: WebGLProgram;
  uniforms: Record<(typeof UNIFORMS)[K][number], WebGLUniformLocation | null>;
}

interface Target {
  textures: WebGLTexture[];
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

interface Targets {
  /** The cached geometry: one texture per pass through the disk. */
  volume: Target;
  /** The outer layer smoothed, worked out once from the volume. */
  smooth: Target;
  scene: Target;
  bloom: Target[];
}

/** Texture units, fixed for the life of the context. */
const UNIT = {
  paths: 0,
  profile: 1,
  chroma: 2,
  noise: 3,
  source: 4,
  scene: 5,
  bloom: 6,
  volume: 7,
  smooth: 10,
} as const;

export interface RendererEvents {
  /** The graphics context is gone: nothing can be drawn until it returns. */
  lost(): void;
  /** Ready to draw again. */
  restored(): void;
  /** The context came back but could not be rebuilt. */
  failed(): void;
}

/** Ends the current task, so that setting up never blocks input for long. */
const nextTask = (delay = 0) =>
  new Promise<void>((resolve) => setTimeout(resolve, delay));
/**
 * A new context is still being set up in the graphics process; asking about
 * it at once would hold the main thread until that is done.
 */
const CONTEXT_SETTLE_MS = 250;
/** How long to poll a background compile before waiting on it instead. */
const COMPILE_TIMEOUT_MS = 10_000;

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  return context;
}

/**
 * Draws the singularity. The light paths through the disk's volume are marched
 * once per size into a cached geometry buffer; each frame then colors it with
 * the moving gas into a floating-point target, adds bloom, and finishes with
 * tone mapping, the shadow and the photon ring. Everything renders off screen
 * so that the visible canvas stays an ordinary 2D one.
 */
export class SingularityRenderer {
  private noise?: ReturnType<typeof createNoise>;
  private paths?: ReturnType<typeof traceTable>;
  private programs!: { [K in Name]: Program<K> };
  private targets: Targets | null = null;
  private traced = false;
  private quality: QualityProfile = PROFILES.high;
  private view: Viewport = layoutViewport(1, 1);
  private ratio = 1;
  private theme: ThemeName = 'dark';
  /** False while the context is lost or being rebuilt. */
  private usable = false;
  private disposed = false;
  /** Counts builds, so that one overtaken by a context loss gives up. */
  private generation = 0;
  /** Marks the end of the submitted frame in the graphics queue. */
  private fence: WebGLSync | null = null;

  /**
   * Resolves once the shaders and lookup tables are in place, working in
   * separate tasks. Rejects if this device cannot draw the singularity.
   */
  static async create(canvas: HTMLCanvasElement, events: RendererEvents) {
    const context = context2d(canvas);
    const surface = document.createElement('canvas');
    const gl = surface.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      // The frame is copied out in a later task than the one that drew it.
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('WebGL 2 is unavailable');
    const renderer = new SingularityRenderer(
      canvas,
      context,
      surface,
      gl,
      events,
    );
    await renderer.build();
    return renderer;
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
    private readonly surface: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    private readonly events: RendererEvents,
  ) {
    surface.addEventListener('webglcontextlost', (event) => {
      if (this.disposed) return;
      // Asks the browser to give the context back.
      event.preventDefault();
      this.generation += 1;
      this.usable = false;
      this.targets = null;
      this.fence = null;
      this.events.lost();
    });
    surface.addEventListener('webglcontextrestored', () => {
      if (this.disposed) return;
      void this.build().then(
        () => this.usable && this.events.restored(),
        () => this.events.failed(),
      );
    });
  }

  get ready() {
    return this.usable;
  }

  /** Releases the context and everything on the graphics card. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.usable = false;
    this.releaseTargets();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  get pixelRatio() {
    return this.ratio;
  }

  get size() {
    return { width: this.view.width, height: this.view.height };
  }

  /** How finely the geometry is marched; takes effect on the next frame. */
  setQuality(quality: QualityProfile) {
    if (quality.tier === this.quality.tier) return;
    this.quality = quality;
    this.releaseTargets();
  }

  resize(width: number, height: number, ratio: number) {
    this.view = layoutViewport(width, height);
    this.ratio = ratio;
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (this.canvas.width === w && this.canvas.height === h) return;
    for (const surface of [this.canvas, this.surface]) {
      surface.width = w;
      surface.height = h;
    }
    this.releaseTargets();
  }

  setTheme(theme: ThemeName) {
    this.theme = theme;
  }

  /** Draws and copies a frame at once, waiting for the graphics card. */
  draw(time: number) {
    return this.submit(time) && this.present();
  }

  /** True once the submitted frame can be copied without waiting for it. */
  settled() {
    const { gl, fence } = this;
    return !!fence && gl.clientWaitSync(fence, 0, 0) !== gl.TIMEOUT_EXPIRED;
  }

  get pending() {
    return !!this.fence;
  }

  /** Copies the last submitted frame to the visible canvas. */
  present() {
    if (!this.usable || this.gl.isContextLost()) return false;
    this.discardFence();
    const { width, height } = this.canvas;
    this.context.clearRect(0, 0, width, height);
    this.context.drawImage(this.surface, 0, 0);
    return true;
  }

  /**
   * Sends a frame to the graphics card without waiting for it. False, leaving
   * the canvas as it was, if the context is not usable.
   */
  submit(time: number) {
    if (!this.usable || this.gl.isContextLost()) return false;
    const { gl, view, ratio, programs } = this;
    const { width, height } = this.canvas;
    const targets = this.ensureTargets(width, height);
    if (!this.traced) this.trace(targets);
    const light = this.theme === 'light';
    const look = LOOKS[this.theme];

    // 1. The moving gas, into the floating-point target.
    gl.useProgram(programs.shade.program);
    this.bind(targets.scene);
    targets.volume.textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + UNIT.volume + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    targets.smooth.textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + UNIT.smooth + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    gl.uniform2f(programs.shade.uniforms.uSize, width, height);
    gl.uniform2f(
      programs.shade.uniforms.uCenter,
      view.cx * ratio,
      height - view.cy * ratio,
    );
    gl.uniform1f(programs.shade.uniforms.uScale, view.unit * ratio);
    gl.uniform1f(programs.shade.uniforms.uTime, time);
    const colors = palette[ACTIVE_PALETTE];
    gl.uniform3fv(programs.shade.uniforms.uWarm, colors.warm);
    gl.uniform3fv(programs.shade.uniforms.uSlate, colors.slate);
    gl.uniform3fv(programs.shade.uniforms.uDusk, colors.dusk);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. Bloom: blur down a chain of half-size levels, then add back up.
    if (look.bloom > 0) this.blur(targets);

    // 3. Tone mapping and compositing onto the visible surface.
    const post = programs.composite.uniforms;
    gl.useProgram(programs.composite.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.activeTexture(gl.TEXTURE0 + UNIT.scene);
    gl.bindTexture(gl.TEXTURE_2D, targets.scene.textures[0]);
    gl.activeTexture(gl.TEXTURE0 + UNIT.bloom);
    gl.bindTexture(gl.TEXTURE_2D, targets.bloom[0].textures[0]);
    gl.uniform2f(post.uSize, width, height);
    gl.uniform2f(post.uCenter, view.cx * ratio, height - view.cy * ratio);
    gl.uniform1f(post.uScale, view.unit * ratio);
    gl.uniform1f(post.uBloomStrength, look.bloom);
    gl.uniform1f(post.uExposure, look.exposure);
    gl.uniform1f(post.uLight, light ? 1 : 0);
    const gap = Array.from(
      { length: GAP_STOPS },
      (_, i) => colors.gap[Math.min(i, colors.gap.length - 1)],
    );
    gl.uniform4fv(
      post.uGap,
      gap.flatMap(([at, color]) => [at, ...rgb(color)]),
    );
    gl.uniform3fv(post.uRing, rgb(light ? INK.photonRing : colors.photonRing));
    gl.uniform3fv(post.uHalo, rgb(colors.halo));
    gl.uniform3fv(post.uInk, INK.gas.flatMap(rgb));
    gl.uniform3fv(post.uShadowInk, INK.shadow.flatMap(rgb));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.discardFence();
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return true;
  }

  private discardFence() {
    if (this.fence) this.gl.deleteSync(this.fence);
    this.fence = null;
  }

  /** Marches the geometry buffer, one subsample per draw, summed. */
  private trace({ volume, smooth }: Targets) {
    const { gl, view, ratio } = this;
    const { march, samples } = this.quality;
    const { uniforms, program } = this.programs.trace;
    const scale = volume.width / this.canvas.width;
    gl.useProgram(program);
    this.bind(volume);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform2f(
      uniforms.uCenter,
      view.cx * ratio * scale,
      volume.height - view.cy * ratio * scale,
    );
    gl.uniform1f(uniforms.uScale, view.unit * ratio * scale);
    gl.uniform1i(uniforms.uSteps, march);
    gl.uniform1f(uniforms.uWeight, 1 / samples);
    jitter(samples).forEach(([x, y], i) => {
      gl.uniform2f(uniforms.uJitter, x, y);
      gl.uniform1f(uniforms.uSlice, (i + 0.5) / samples);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.flush();
    });
    gl.disable(gl.BLEND);

    gl.useProgram(this.programs.prefilter.program);
    this.bind(smooth);
    [1, 2].forEach((layer) => {
      gl.activeTexture(gl.TEXTURE0 + UNIT.volume + layer);
      gl.bindTexture(gl.TEXTURE_2D, volume.textures[layer]);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.traced = true;
  }

  private bind(target: Target) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.width, target.height);
  }

  private blur(targets: Targets) {
    const { gl, programs } = this;
    const levels = targets.bloom;
    gl.useProgram(programs.down.program);
    gl.activeTexture(gl.TEXTURE0 + UNIT.source);
    let source = targets.scene;
    levels.forEach((level, index) => {
      this.bind(level);
      gl.bindTexture(gl.TEXTURE_2D, source.textures[0]);
      gl.uniform2f(
        programs.down.uniforms.uTexel,
        1 / source.width,
        1 / source.height,
      );
      gl.uniform1f(
        programs.down.uniforms.uThreshold,
        index === 0 ? BLOOM_THRESHOLD : 0,
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      source = level;
    });

    gl.useProgram(programs.up.program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = levels.length - 1; i > 0; i--) {
      const from = levels[i];
      const to = levels[i - 1];
      this.bind(to);
      gl.bindTexture(gl.TEXTURE_2D, from.textures[0]);
      gl.uniform2f(
        programs.up.uniforms.uTexel,
        1 / from.width,
        1 / from.height,
      );
      gl.uniform2f(programs.up.uniforms.uTarget, to.width, to.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
  }

  private texture(
    unit: number,
    format: number,
    width: number,
    height: number,
    source: number,
    type: number,
    data: ArrayBufferView | null,
    wrap: number = this.gl.CLAMP_TO_EDGE,
  ): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      format,
      width,
      height,
      0,
      source,
      type,
      data,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  }

  /** A framebuffer of half-float textures of one size, by channel count. */
  private createTarget(
    width: number,
    height: number,
    channels: readonly (2 | 4)[] = [4],
  ): Target {
    const { gl } = this;
    const framebuffer = gl.createFramebuffer()!;
    const textures = channels.map((count) =>
      this.texture(
        UNIT.source,
        count === 2 ? gl.RG16F : gl.RGBA16F,
        width,
        height,
        count === 2 ? gl.RG : gl.RGBA,
        gl.HALF_FLOAT,
        null,
      ),
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    const buffers = textures.map((texture, i) => {
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0 + i,
        gl.TEXTURE_2D,
        texture,
        0,
      );
      return gl.COLOR_ATTACHMENT0 + i;
    });
    gl.drawBuffers(buffers);
    return { textures, framebuffer, width, height };
  }

  private ensureTargets(width: number, height: number): Targets {
    if (this.targets) return this.targets;
    const scale = this.quality.volumeScale;
    const cached: [number, number] = [
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    ];
    const volume = this.createTarget(...cached, [4, 4, 4]);
    const smooth = this.createTarget(...cached, [4, 2]);
    const scene = this.createTarget(width, height);
    const bloom: Target[] = [];
    let w = width;
    let h = height;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      bloom.push(this.createTarget(w, h));
    }
    this.traced = false;
    return (this.targets = { volume, smooth, scene, bloom });
  }

  private releaseTargets() {
    const { gl, targets } = this;
    if (!targets) return;
    const { volume, smooth, scene, bloom } = targets;
    for (const target of [volume, smooth, scene, ...bloom]) {
      target.textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteFramebuffer(target.framebuffer);
    }
    this.targets = null;
  }

  /** Starts a compile and link; nothing here waits for the driver. */
  private compile(fragment: string): WebGLProgram {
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
    return program;
  }

  /** Waits, without blocking, for drivers that compile in the background. */
  private async compiled(programs: WebGLProgram[]) {
    const { gl } = this;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    if (!parallel) return;
    const deadline = performance.now() + COMPILE_TIMEOUT_MS;
    while (
      !gl.isContextLost() &&
      performance.now() < deadline &&
      !programs.every((program) =>
        gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
      )
    )
      await nextTask(8);
  }

  private link<K extends Name>(name: K, program: WebGLProgram): Program<K> {
    const { gl } = this;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(
        `The ${name} shader did not link: ${gl.getProgramInfoLog(program) ?? ''}`,
      );
    const uniforms = Object.fromEntries(
      UNIFORMS[name].map((uniform) => [
        uniform,
        gl.getUniformLocation(program, uniform),
      ]),
    ) as Program<K>['uniforms'];
    return { program, uniforms };
  }

  /** Compiles the shaders and uploads the lookup tables. */
  private async build() {
    const { gl } = this;
    const generation = ++this.generation;
    const overtaken = () =>
      this.disposed || generation !== this.generation || gl.isContextLost();
    this.usable = false;
    // A restored context has none of the old objects.
    this.targets = null;
    this.fence = null;
    await nextTask();
    this.noise ??= createNoise(SEED);
    await nextTask();
    this.paths ??= traceTable(PATH_SAMPLES, PATHS);
    await nextTask(CONTEXT_SETTLE_MS);
    if (overtaken()) return;

    // The geometry buffer holds positions, so it needs floating point.
    if (!gl.getExtension('EXT_color_buffer_float'))
      throw new Error('Floating-point render targets are unavailable');
    const pending = {
      trace: this.compile(TRACE),
      prefilter: this.compile(PREFILTER),
      shade: this.compile(SHADE),
      down: this.compile(DOWNSAMPLE),
      up: this.compile(UPSAMPLE),
      composite: this.compile(COMPOSITE),
    };
    await this.compiled(Object.values(pending));
    const programs: Partial<Record<Name, Program<Name>>> = {};
    for (const name of Object.keys(pending) as Name[]) {
      // Without background compiling, each check waits for the driver.
      await nextTask();
      if (overtaken()) return;
      programs[name] = this.link(name, pending[name]);
    }
    this.programs = programs as { [K in Name]: Program<K> };
    this.upload();
    this.usable = true;
  }

  private upload() {
    const { gl } = this;
    const { trace, prefilter, shade, down, up, composite } = this.programs;
    gl.useProgram(trace.program);
    gl.uniform1i(trace.uniforms.uPaths, UNIT.paths);
    gl.uniform1i(trace.uniforms.uProfile, UNIT.profile);
    gl.useProgram(prefilter.program);
    gl.uniform1i(prefilter.uniforms.uOuter, UNIT.volume + 1);
    gl.uniform1i(prefilter.uniforms.uShape, UNIT.volume + 2);
    gl.useProgram(shade.program);
    gl.uniform1i(shade.uniforms.uPlace, UNIT.smooth);
    gl.uniform1i(shade.uniforms.uSpread, UNIT.smooth + 1);
    gl.uniform1i(shade.uniforms.uInner, UNIT.volume);
    gl.uniform1i(shade.uniforms.uOuter, UNIT.volume + 1);
    gl.uniform1i(shade.uniforms.uShape, UNIT.volume + 2);
    gl.uniform1i(shade.uniforms.uChroma, UNIT.chroma);
    gl.uniform1i(shade.uniforms.uNoise, UNIT.noise);
    gl.useProgram(down.program);
    gl.uniform1i(down.uniforms.uSource, UNIT.source);
    gl.useProgram(up.program);
    gl.uniform1i(up.uniforms.uSource, UNIT.source);
    gl.useProgram(composite.program);
    gl.uniform1i(composite.uniforms.uScene, UNIT.scene);
    gl.uniform1i(composite.uniforms.uBloom, UNIT.bloom);
    gl.uniform1i(composite.uniforms.uInner, UNIT.volume);
    gl.uniform1i(composite.uniforms.uOuter, UNIT.volume + 1);

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.texture(
      UNIT.paths,
      gl.R16F,
      PATH_SAMPLES,
      PATHS,
      gl.RED,
      gl.FLOAT,
      this.paths!,
    );
    this.texture(
      UNIT.profile,
      gl.RG16F,
      PROFILE_SIZE,
      1,
      gl.RG,
      gl.FLOAT,
      buildProfile(),
    );
    this.texture(
      UNIT.chroma,
      gl.RGBA16F,
      CHROMA_SIZE,
      1,
      gl.RGBA,
      gl.FLOAT,
      buildChroma(palette[ACTIVE_PALETTE].gas),
    );
    this.texture(
      UNIT.noise,
      gl.RGBA8,
      NOISE_SIZE,
      NOISE_SIZE,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.noise!,
      gl.REPEAT,
    );
  }
}
