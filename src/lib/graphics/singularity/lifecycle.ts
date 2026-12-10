import {
  chooseTier,
  lowerTier,
  missesBudget,
  MOTION_STORAGE_KEY,
  pixelRatio,
  PROFILES,
  STILL_TIME,
} from './config';
import { SingularityRenderer } from './renderer';
import type {
  MotionState,
  QualityTier,
  RendererStats,
  ThemeName,
} from './types';

export interface MotionInputs {
  pageVisible: boolean;
  onScreen: boolean;
  reducedMotion: boolean;
  userPaused: boolean;
}

/** `static` holds one composed frame; `paused` resumes on its own. */
export function resolveMotion(inputs: MotionInputs): MotionState {
  if (inputs.reducedMotion || inputs.userPaused) return 'static';
  return inputs.pageVisible && inputs.onScreen ? 'running' : 'paused';
}

const SAMPLE_FRAMES = 90;

const currentTheme = (): ThemeName =>
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

function storedPause(): boolean {
  try {
    return localStorage.getItem(MOTION_STORAGE_KEY) === 'paused';
  } catch {
    return false;
  }
}

/** Defines `<apex-singularity>`, which owns every observer and animation frame. */
export function defineSingularity() {
  if (customElements.get('apex-singularity')) return;

  class ApexSingularity extends HTMLElement {
    private renderer?: SingularityRenderer;
    private abort = new AbortController();
    private observers: { disconnect(): void }[] = [];
    private reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    private tier: QualityTier = 'high';
    private state: MotionState = 'paused';
    private request = 0;
    private last = 0;
    private time = 0;
    private frames = 0;
    private sampled = 0;
    private sampledMs = 0;
    private onScreen = false;
    private userPaused = false;
    private frozen = false;
    private sized = false;

    connectedCallback() {
      const canvas = this.querySelector('canvas');
      if (!canvas) return;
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
      try {
        this.renderer = new SingularityRenderer(canvas, PROFILES[this.tier]);
        this.renderer.setTheme(currentTheme());
      } catch {
        // The CSS fallback stays in place.
        return;
      }

      this.abort = new AbortController();
      const { signal } = this.abort;
      this.time = STILL_TIME;
      this.userPaused = storedPause();

      const resize = new ResizeObserver(() => this.measure(canvas));
      resize.observe(canvas);
      const intersection = new IntersectionObserver((entries) => {
        this.onScreen = entries[entries.length - 1].isIntersecting;
        this.update();
      });
      intersection.observe(this);
      const theme = new MutationObserver(() => {
        this.renderer?.setTheme(currentTheme());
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
          if (tier) this.applyTier(tier);
          this.update();
          this.render();
        },
        { signal },
      );
      this.update();
    }

    disconnectedCallback() {
      this.stop();
      this.abort.abort();
      this.observers.forEach((observer) => observer.disconnect());
      this.observers = [];
      this.renderer = undefined;
      this.sized = false;
      delete this.dataset.ready;
    }

    stats(): RendererStats | null {
      if (!this.renderer) return null;
      return {
        state: this.state,
        frames: this.frames,
        time: this.time,
        tier: this.tier,
        theme: currentTheme(),
        particles: this.renderer.particles,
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
      this.sized = true;
      this.render();
    }

    private render() {
      if (!this.renderer || !this.sized) return;
      this.renderer.draw(this.time);
      this.frames += 1;
      this.dataset.ready = '';
      this.dataset.palette = currentTheme();
    }

    private applyTier(tier: QualityTier) {
      const canvas = this.querySelector('canvas');
      if (!this.renderer || !canvas) return;
      this.tier = tier;
      this.dataset.quality = tier;
      this.renderer.setProfile(PROFILES[tier]);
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
      this.state = this.frozen
        ? 'static'
        : resolveMotion({
            pageVisible: !document.hidden,
            onScreen: this.onScreen,
            reducedMotion: this.reduced.matches,
            userPaused: this.userPaused,
          });
      this.dataset.state = this.state;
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
        this.request = requestAnimationFrame(this.tick);
      }
    }

    private stop() {
      cancelAnimationFrame(this.request);
      this.request = 0;
    }

    private tick = (now: number) => {
      this.request = requestAnimationFrame(this.tick);
      const { fps } = PROFILES[this.tier];
      if (!this.last) {
        this.last = now;
        return;
      }
      const elapsed = now - this.last;
      // Two milliseconds of slack keeps 60 fps on a 60 Hz display.
      if (elapsed < 1000 / fps - 2) return;
      this.last = now;
      this.time += Math.min(elapsed, 100) / 1000;
      this.render();

      this.sampled += 1;
      this.sampledMs += Math.min(elapsed, 250);
      if (this.sampled < SAMPLE_FRAMES) return;
      const average = this.sampledMs / this.sampled;
      this.sampled = 0;
      this.sampledMs = 0;
      if (this.tier !== 'low' && missesBudget(average, fps))
        this.applyTier(lowerTier(this.tier));
    };
  }

  customElements.define('apex-singularity', ApexSingularity);
}
