import {
  chooseTier,
  missesBudget,
  MOTION_STORAGE_KEY,
  pixelRatio,
  PROFILES,
  SEED,
  slowerRate,
  STILL_TIME,
} from './config';
import { layoutViewport } from './geometry';
import { SingularityRenderer } from './renderer';
import { StarfieldRenderer, type Pointer } from './starfield';
import type {
  MotionState,
  QualityTier,
  RendererStats,
  ThemeName,
} from './types';

export interface MotionInputs {
  /** The graphics context is lost; drawing waits for it to return. */
  graphicsLost?: boolean;
  pageVisible: boolean;
  onScreen: boolean;
  reducedMotion: boolean;
  userPaused: boolean;
}

/** `static` holds one composed frame; `paused` resumes on its own. */
export function resolveMotion(inputs: MotionInputs): MotionState {
  if (inputs.reducedMotion || inputs.userPaused) return 'static';
  return inputs.pageVisible && inputs.onScreen && !inputs.graphicsLost
    ? 'running'
    : 'paused';
}

/** A resize must hold this long before the geometry is marched again. */
const RESIZE_SETTLE_MS = 120;
const SAMPLE_FRAMES = 90;
/** Start-up frames that say nothing about the device. */
const WARMUP_FRAMES = 30;

const currentTheme = (): ThemeName =>
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

function storedPause(): boolean {
  try {
    return localStorage.getItem(MOTION_STORAGE_KEY) === 'paused';
  } catch {
    return false;
  }
}

const restingPointer = (): Pointer => ({
  x: -1e4,
  y: -1e4,
  strength: 0,
});

/**
 * Defines `<apex-singularity>`, which owns every observer and animation frame,
 * including those of the star field in the surrounding `[data-sky-scene]`.
 */
export function defineSingularity() {
  if (customElements.get('apex-singularity')) return;

  class ApexSingularity extends HTMLElement {
    private renderer?: SingularityRenderer;
    private sky?: StarfieldRenderer;
    private scene: HTMLElement = this;
    private pointer = restingPointer();
    private cursor: { x: number; y: number } | null = null;
    private abort = new AbortController();
    private observers: { disconnect(): void }[] = [];
    private reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    private tier: QualityTier = 'high';
    private fps = PROFILES.high.fps;
    private state: MotionState = 'paused';
    private request = 0;
    private last = 0;
    private time = 0;
    private frames = 0;
    private sampled = 0;
    private warmup = 0;
    private sampledMs = 0;
    private onScreen = false;
    private userPaused = false;
    private frozen = false;
    private sized = false;
    private lost = false;
    private resizeTimer = 0;
    /** True once a first frame has reached the canvas. */
    private warm = false;

    connectedCallback() {
      const canvas = this.querySelector('canvas');
      if (!canvas) return;
      this.abort = new AbortController();
      void this.start(canvas, this.abort.signal);
    }

    /** Sets up in separate tasks; the CSS composition shows meanwhile. */
    private async start(canvas: HTMLCanvasElement, signal: AbortSignal) {
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean };
      };
      this.tier = chooseTier({
        width: window.innerWidth,
        cores: nav.hardwareConcurrency || 4,
        memory: nav.deviceMemory,
        coarsePointer: window.matchMedia('(pointer: coarse)').matches,
        saveData: !!nav.connection?.saveData,
      });
      this.fps = PROFILES[this.tier].fps;
      let renderer: SingularityRenderer;
      this.lost = false;
      try {
        renderer = await SingularityRenderer.create(canvas, {
          lost: () => {
            this.lost = true;
            this.warm = false;
            // Shows the CSS composition instead of an empty canvas.
            delete this.dataset.ready;
            this.update();
          },
          restored: () => {
            this.lost = false;
            void this.firstFrame();
            this.update();
          },
          failed: () => this.fail(),
        });
      } catch {
        // The CSS fallback stays in place.
        return;
      }
      if (signal.aborted) {
        renderer.dispose();
        return;
      }
      this.renderer = renderer;
      this.lost ||= !renderer.ready;
      renderer.setQuality(PROFILES[this.tier]);
      renderer.setTheme(currentTheme());

      this.scene = this.closest<HTMLElement>('[data-sky-scene]') ?? this;
      const stars =
        this.scene.querySelector<HTMLCanvasElement>('canvas[data-sky]');
      if (stars) {
        this.sky = new StarfieldRenderer(stars, SEED + 1);
        this.sky.setTheme(currentTheme());
      }

      this.time = STILL_TIME;
      this.userPaused = storedPause();

      const resize = new ResizeObserver(() => {
        // Show the first size at once; after that, wait for resizing to stop.
        if (!this.sized) return this.measure(canvas);
        clearTimeout(this.resizeTimer);
        this.resizeTimer = window.setTimeout(
          () => this.measure(canvas),
          RESIZE_SETTLE_MS,
        );
      });
      resize.observe(canvas);
      resize.observe(this.scene);
      const intersection = new IntersectionObserver((entries) => {
        this.onScreen = entries[entries.length - 1].isIntersecting;
        this.update();
      });
      // The sky spans the whole scene, so it decides what is on screen.
      intersection.observe(this.scene);
      const theme = new MutationObserver(() => {
        this.renderer?.setTheme(currentTheme());
        this.sky?.setTheme(currentTheme());
        this.render();
      });
      theme.observe(document.documentElement, {
        attributeFilter: ['data-theme'],
      });
      this.observers = [resize, intersection, theme];

      document.addEventListener('visibilitychange', () => this.update(), {
        signal,
      });
      this.reduced.addEventListener('change', () => this.update(), { signal });
      // Listening on the window never intercepts clicks or scrolling.
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType !== 'touch')
            this.cursor = { x: event.clientX, y: event.clientY };
        },
        { signal, passive: true },
      );
      document.documentElement.addEventListener(
        'pointerleave',
        () => (this.cursor = null),
        { signal },
      );
      this.querySelector('button')?.addEventListener(
        'click',
        () => this.toggle(),
        { signal },
      );
      // Reproducible frames for visual tests: freezes at a chosen time.
      this.addEventListener(
        'singularity:seek',
        (event) => {
          const { time, tier } = (
            event as CustomEvent<{ time: number; tier?: QualityTier }>
          ).detail;
          this.frozen = true;
          this.time = time;
          this.rest();
          if (tier) this.applyTier(tier);
          this.update();
          this.render();
        },
        { signal },
      );
      this.update();
    }

    disconnectedCallback() {
      this.teardown();
    }

    private teardown() {
      this.stop();
      this.abort.abort();
      this.observers.forEach((observer) => observer.disconnect());
      this.observers = [];
      clearTimeout(this.resizeTimer);
      this.renderer?.dispose();
      this.renderer = undefined;
      this.sky = undefined;
      this.sized = false;
      this.warm = false;
      delete this.dataset.ready;
    }

    /** Gives up for good, leaving the CSS composition in place. */
    private fail() {
      this.teardown();
      this.state = 'static';
      this.dataset.state = this.state;
      const button = this.querySelector('button');
      if (button) button.hidden = true;
    }

    stats(): RendererStats | null {
      if (!this.renderer) return null;
      return {
        state: this.state,
        frames: this.frames,
        time: this.time,
        tier: this.tier,
        fps: this.fps,
        theme: currentTheme(),
        stars: this.sky?.stars ?? 0,
        pointer: this.pointer.strength,
        dpr: this.renderer.pixelRatio,
        ...this.renderer.size,
      };
    }

    private measure(canvas: HTMLCanvasElement) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!this.renderer || !width || !height) return;
      this.renderer.resize(
        width,
        height,
        pixelRatio(
          window.devicePixelRatio,
          PROFILES[this.tier].dprCap,
          width,
          height,
        ),
      );
      const first = !this.sized;
      this.sized = true;
      this.measureSky(width, height);
      if (first) void this.firstFrame();
      else this.render();
    }

    /**
     * The first frame includes the march through the disk, so it is waited for
     * without holding the main thread.
     */
    private async firstFrame() {
      const renderer = this.renderer;
      if (!renderer || !this.sized) return;
      try {
        if (!renderer.submit(this.time)) return;
        while (renderer.pending && !renderer.settled())
          await new Promise((resolve) => setTimeout(resolve, 16));
        // A frame drawn meanwhile, or a lost context, leaves nothing to copy.
        if (renderer !== this.renderer || !renderer.pending) return;
        if (renderer.present()) this.shown();
      } catch {
        this.fail();
      }
    }

    private measureSky(canvasWidth: number, canvasHeight: number) {
      if (!this.sky) return;
      const width = this.scene.clientWidth;
      const height = this.scene.clientHeight;
      if (!width || !height) return;
      const profile = PROFILES[this.tier];
      this.sky.resize(
        width,
        height,
        // Dots and hairlines need less resolution than the black hole.
        pixelRatio(
          window.devicePixelRatio,
          profile.tier === 'high' ? 1.25 : 1,
          width,
          height,
        ),
        profile.stars,
      );
      const origin = this.scene.getBoundingClientRect();
      const art = this.getBoundingClientRect();
      const view = layoutViewport(canvasWidth, canvasHeight);
      const text = this.scene
        .querySelector('[data-sky-quiet]')
        ?.getBoundingClientRect();
      this.sky.setScene({
        hole: {
          x: art.left - origin.left + view.cx,
          y: art.top - origin.top + view.cy,
          unit: view.unit,
        },
        quiet: text
          ? {
              left: text.left - origin.left,
              top: text.top - origin.top,
              right: text.right - origin.left,
              bottom: text.bottom - origin.top,
            }
          : null,
      });
    }

    /** Fades the cursor links in while the mouse is over the scene. */
    private follow(seconds: number) {
      const { cursor, pointer } = this;
      if (!cursor && pointer.strength < 0.001) return;
      const box = this.scene.getBoundingClientRect();
      const inside =
        !!cursor &&
        cursor.x >= box.left &&
        cursor.x <= box.right &&
        cursor.y >= box.top &&
        cursor.y <= box.bottom;
      if (inside) {
        // The links start exactly at the cursor, without trailing behind it.
        pointer.x = cursor.x - box.left;
        pointer.y = cursor.y - box.top;
      }
      const ease = 1 - Math.exp(-seconds * 7);
      pointer.strength += ((inside ? 1 : 0) - pointer.strength) * ease;
    }

    private rest() {
      this.pointer = restingPointer();
    }

    /** Draws now, for changes that must not lag: theme, size, a still frame. */
    private render() {
      if (!this.renderer || !this.sized || !this.warm) return;
      try {
        if (!this.renderer.draw(this.time)) return;
      } catch {
        this.fail();
        return;
      }
      this.shown();
    }

    private shown() {
      this.warm = true;
      this.sky?.draw(this.time, this.pointer);
      this.frames += 1;
      this.dataset.ready = '';
      this.dataset.palette = currentTheme();
    }

    private applyTier(tier: QualityTier) {
      const canvas = this.querySelector('canvas');
      if (!this.renderer || !canvas) return;
      this.tier = tier;
      this.fps = PROFILES[tier].fps;
      this.dataset.quality = tier;
      this.renderer.setQuality(PROFILES[tier]);
      this.measure(canvas);
    }

    private toggle() {
      this.userPaused = !this.userPaused;
      this.frozen = false;
      try {
        localStorage.setItem(
          MOTION_STORAGE_KEY,
          this.userPaused ? 'paused' : 'running',
        );
      } catch {
        // The preference lasts for this page view only.
      }
      this.update();
    }

    private update() {
      if (!this.renderer) return;
      this.state = this.frozen
        ? 'static'
        : resolveMotion({
            pageVisible: !document.hidden,
            onScreen: this.onScreen,
            reducedMotion: this.reduced.matches,
            userPaused: this.userPaused,
            graphicsLost: this.lost,
          });
      this.dataset.state = this.state;
      if (this.reduced.matches) {
        this.rest();
        this.render();
      }
      this.dataset.quality = this.tier;

      const button = this.querySelector('button');
      if (button) {
        button.hidden = this.reduced.matches;
        const label = this.userPaused
          ? button.dataset.playLabel
          : button.dataset.pauseLabel;
        button.setAttribute('aria-label', label ?? '');
        button.title = label ?? '';
        button.dataset.paused = String(this.userPaused);
      }

      if (this.state !== 'running') this.stop();
      else if (!this.request) {
        this.last = 0;
        this.sampled = 0;
        this.sampledMs = 0;
        this.warmup = WARMUP_FRAMES;
        this.request = requestAnimationFrame(this.tick);
      }
    }

    private stop() {
      cancelAnimationFrame(this.request);
      this.request = 0;
    }

    private tick = (now: number) => {
      this.request = requestAnimationFrame(this.tick);
      const renderer = this.renderer;
      if (!renderer || !this.warm) return;
      if (!this.last) {
        this.last = now;
        return;
      }
      const elapsed = now - this.last;
      // The slack keeps an even cadence on 60, 75, 120 and 144 Hz displays.
      if (elapsed < 1000 / this.fps - 4) return;
      // Copying a frame the card has not finished would block; try next time.
      if (renderer.pending && !renderer.settled()) return;
      this.last = now;
      const seconds = Math.min(elapsed, 100) / 1000;
      this.time += seconds;
      this.follow(seconds);
      // Shows the frame sent last time, then sends the next one.
      try {
        if (renderer.pending && renderer.present()) this.shown();
        renderer.submit(this.time);
      } catch {
        this.fail();
        return;
      }

      if (this.warmup > 0) {
        this.warmup -= 1;
        return;
      }
      this.sampled += 1;
      this.sampledMs += Math.min(elapsed, 250);
      if (this.sampled < SAMPLE_FRAMES) return;
      const average = this.sampledMs / this.sampled;
      this.sampled = 0;
      this.sampledMs = 0;
      // Only the rate adapts: swapping the scene mid-view would make it jump.
      if (this.fps > 20 && missesBudget(average, this.fps))
        this.fps = slowerRate(this.fps);
    };
  }

  customElements.define('apex-singularity', ApexSingularity);
}
