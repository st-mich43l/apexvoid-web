// Laboratory measurements of a running build. Not a CI gate: timings depend on
// the machine. See docs/performance.md.
//
//   node scripts/measure-performance.mjs http://127.0.0.1:8080 [out.json]
//
// GPU=1 uses the host GPU through ANGLE; otherwise Chromium rasterizes in
// software. LIGHTHOUSE=/path/to/lighthouse adds Lighthouse runs (RUNS, default
// 3, median reported).
/* global PerformanceObserver, MutationObserver */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const base = (process.argv[2] ?? 'http://127.0.0.1:8080').replace(/\/$/, '');
const out = process.argv[3];
const gpu = process.env.GPU === '1';
const gpuFlags = gpu
  ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist']
  : [];
const runs = Number(process.env.RUNS ?? 3);
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const devices = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  },
};

async function inspect(browser, name, theme) {
  const context = await browser.newContext({
    ...devices[name],
    colorScheme: theme,
  });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await session.send('Network.enable');
  if (name === 'mobile')
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const types = new Map();
  const bytes = {};
  session.on('Network.responseReceived', ({ requestId, type }) =>
    types.set(requestId, type),
  );
  session.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const type = types.get(requestId) ?? 'Other';
    bytes[type] = (bytes[type] ?? 0) + encodedDataLength;
  });
  await page.addInitScript(() => {
    window.longTasks = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        window.longTasks.push(entry.duration);
    }).observe({ type: 'longtask', buffered: true });
    new MutationObserver((_, observer) => {
      if (!document.querySelector('apex-singularity[data-ready]')) return;
      window.readyAt = performance.now();
      observer.disconnect();
    }).observe(document, { subtree: true, attributes: true });
  });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page
    .waitForFunction(() => window.readyAt !== undefined, null, {
      timeout: 60_000,
    })
    .catch(() => {});
  const frames = () =>
    page.evaluate(
      () => document.querySelector('apex-singularity')?.stats?.()?.frames ?? 0,
    );
  // Let start-up work and the rate adaptation settle before counting.
  await page.waitForTimeout(6000);
  const before = await frames();
  const from = Date.now();
  await page.waitForTimeout(5000);
  const fps = ((await frames()) - before) / ((Date.now() - from) / 1000);
  const state = await page.evaluate(() => {
    const host = document.querySelector('apex-singularity');
    const canvases = [...document.querySelectorAll('canvas')];
    return {
      rendererReadyMs: window.readyAt && Math.round(window.readyAt),
      longTasks: window.longTasks.length,
      longestTaskMs: Math.round(Math.max(0, ...window.longTasks)),
      blockingMs: Math.round(
        window.longTasks.reduce((sum, ms) => sum + Math.max(0, ms - 50), 0),
      ),
      canvasPixels: canvases.reduce((sum, c) => sum + c.width * c.height, 0),
      stats: host?.stats?.() ?? null,
    };
  });
  await context.close();
  return {
    ...state,
    fps: Math.round(fps * 10) / 10,
    transferBytes: {
      ...bytes,
      total: Object.values(bytes).reduce((a, b) => a + b, 0),
    },
  };
}

function lighthouse(binary, preset) {
  const dir = mkdtempSync(join(tmpdir(), 'avw-lh-'));
  const results = [];
  for (let run = 0; run < runs; run++) {
    const file = join(dir, `${preset}-${run}.json`);
    execFileSync(
      binary,
      [
        `${base}/`,
        '--quiet',
        '--output=json',
        `--output-path=${file}`,
        `--chrome-flags=--headless=new --no-sandbox ${gpuFlags.join(' ')}`,
        ...(preset === 'desktop' ? ['--preset=desktop'] : []),
      ],
      {
        // Under WSL, Chrome's launcher writes its profile relative to here.
        cwd: dir,
        stdio: 'ignore',
        env: { ...process.env, CHROME_PATH: chromium.executablePath() },
      },
    );
    results.push(JSON.parse(readFileSync(file, 'utf8')));
  }
  const score = (id) =>
    median(results.map((r) => Math.round(r.categories[id].score * 100)));
  const audit = (id) => median(results.map((r) => r.audits[id].numericValue));
  return {
    version: results[0].lighthouseVersion,
    performance: score('performance'),
    performanceRuns: results.map((r) =>
      Math.round(r.categories.performance.score * 100),
    ),
    accessibility: score('accessibility'),
    bestPractices: score('best-practices'),
    seo: score('seo'),
    fcpMs: Math.round(audit('first-contentful-paint')),
    lcpMs: Math.round(audit('largest-contentful-paint')),
    cls: Math.round(audit('cumulative-layout-shift') * 1000) / 1000,
    tbtMs: Math.round(audit('total-blocking-time')),
  };
}

const browser = await chromium.launch({ args: gpuFlags });
const renderer = await (
  await browser.newPage()
).evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'none';
});
const report = {
  date: new Date().toISOString().slice(0, 10),
  url: base,
  host: `${platform()} ${release()}, ${cpus()[0].model} x${cpus().length}`,
  browser: browser.version(),
  renderer,
  pages: {},
};
for (const name of Object.keys(devices))
  for (const theme of ['dark', 'light'])
    report.pages[`${name} ${theme}`] = await inspect(browser, name, theme);
await browser.close();
if (process.env.LIGHTHOUSE)
  report.lighthouse = {
    runs,
    mobile: lighthouse(process.env.LIGHTHOUSE, 'mobile'),
    desktop: lighthouse(process.env.LIGHTHOUSE, 'desktop'),
  };
const text = JSON.stringify(report, null, 2);
if (out) writeFileSync(out, text);
console.log(text);
