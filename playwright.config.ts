import { readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
/** Set to test a running container instead of the built files. */
const target = process.env.BASE_URL;

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: `test-results/${version}`,
  reporter: process.env.CI
    ? [
        ['line'],
        [
          'html',
          { open: 'never', outputFolder: `playwright-report/${version}` },
        ],
      ]
    : 'list',
  // Baselines come from one container image, so they carry no platform name.
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  use: {
    baseURL: target ?? 'http://127.0.0.1:4321',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // The broad regression suite.
    {
      name: 'chromium',
      testIgnore: /(compat|visual|container)\.spec\.ts/,
      use: devices['Desktop Chrome'],
    },
    // A representative suite in the other two engines.
    {
      name: 'compat-chromium',
      testMatch: /compat\.spec\.ts/,
      use: devices['Desktop Chrome'],
    },
    {
      name: 'compat-firefox',
      testMatch: /compat\.spec\.ts/,
      use: devices['Desktop Firefox'],
    },
    {
      name: 'compat-webkit',
      testMatch: /compat\.spec\.ts/,
      use: devices['Desktop Safari'],
    },
    // Screenshot comparison; run it through scripts/visual.sh.
    {
      name: 'visual',
      testMatch: /visual\.spec\.ts/,
      use: devices['Desktop Chrome'],
    },
    // Against the production image, with BASE_URL.
    {
      name: 'container',
      testMatch: /container\.spec\.ts/,
      use: devices['Desktop Chrome'],
    },
  ],
  webServer: target
    ? undefined
    : {
        command:
          'python3 -m http.server 4321 --bind 127.0.0.1 --directory dist',
        port: 4321,
        reuseExistingServer: !process.env.CI,
      },
});
