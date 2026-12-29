import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/experimental-ct-react';

/** Components whose behaviour depends on the browser: native dialog, popover, anchor positioning, focus, `:dir()`. */
const CROSS_BROWSER_SPECS = [
  '**/src/overlay/**/*.spec.tsx',
  '**/src/feedback/Toast.spec.tsx',
  '**/src/navigation/Breadcrumb.spec.tsx',
  '**/src/navigation/Pagination.spec.tsx',
  '**/src/navigation/Tabs.spec.tsx',
  '**/src/content/Table.spec.tsx',
  '**/src/content/CustomIcon.spec.tsx',
];

/**
 * The Firefox build of Playwright 1.62 hangs at launch on macOS 27, so a local run leaves Firefox out.
 * CI runs it on Linux. Set `PLAYWRIGHT_FIREFOX=1` on a machine where it starts.
 */
const RUNS_FIREFOX = !!process.env.CI || !!process.env.PLAYWRIGHT_FIREFOX;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './',
  /* The base directory, relative to the config file, for snapshot files created with toMatchSnapshot and toHaveScreenshot. */
  snapshotDir: './__snapshots__',
  /* Maximum time one test can run for. */
  timeout: 10 * 1000,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* One for each CPU of the CI runner, which has four. Playwright uses half of the CPUs by default. */
  workers: process.env.CI ? 4 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI
    ? [
        ['line'],
        ['html', { outputFolder: 'playwright-report', open: 'never' }],
        ['json', { outputFile: 'test-results/results.json' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
      ]
    : [['line'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Port to use for Playwright component endpoint. */
    ctPort: 3100,
    ctViteConfig: {
      // The development build of React: in the production one, StrictMode does not repeat the effects.
      define: { 'process.env.NODE_ENV': JSON.stringify('development') },
      resolve: {
        alias: {
          '@docusaurus/theme-common': resolve(__dirname, 'src/documentation/docusaurus-theme-common.mock.ts'),
        },
      },
    },
  },

  /* Expect configuration for assertions */
  expect: {
    toHaveScreenshot: {
      /* Allow minor pixel differences due to font loading/rendering variations */
      maxDiffPixelRatio: 0.02, // Allow up to 2% pixel difference
      /* Use threshold instead of strict pixel matching to handle dimension variations */
      threshold: 0.2, // Allow small visual differences (0-1 scale, where 0 is identical)
    },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium-light',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-dark',
      use: { ...devices['Desktop Chrome'], colorScheme: 'dark' },
      grep: /Visual Regression/,
    },
    // The other browsers only run these specs, without screenshots. They start more slowly.
    ...(RUNS_FIREFOX
      ? [
          {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
            testMatch: CROSS_BROWSER_SPECS,
            grepInvert: /Visual Regression/,
            timeout: 30 * 1000,
          },
        ]
      : []),
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: CROSS_BROWSER_SPECS,
      grepInvert: /Visual Regression/,
      timeout: 30 * 1000,
    },
    // /* Mobile viewports for responsive testing */
    // {
    //   name: 'mobile-chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'mobile-safari',
    //   use: { ...devices['iPhone 13'] },
    // },
  ],
});
