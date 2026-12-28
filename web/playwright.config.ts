import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3100;
const WEB_PORT = 4300;

/** Runs the real app: Rails and MongoDB behind the Angular dev server, on a database of its own. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Without a graphics card, the map takes its time.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    // The city stands still, which spares computers without a graphics card.
    contextOptions: { reducedMotion: 'reduce' },
    // Set this to use a browser that is already installed.
    launchOptions: {
      executablePath: process.env['CHROMIUM_PATH'],
      // Draws the map without a graphics card.
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
  webServer: [
    {
      command: `bin/rails db:mongoid:purge db:mongoid:create_indexes && bin/rails server -p ${API_PORT} -P tmp/pids/e2e.pid`,
      cwd: '../api',
      env: {
        RAILS_ENV: 'test',
        MONGODB_TEST_URI: 'mongodb://localhost:27017/qrib_e2e',
        CACHE_STORE: 'null_store',
      },
      url: `http://localhost:${API_PORT}/up`,
    },
    {
      command: `npx ng serve --port ${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}` },
      url: `http://localhost:${WEB_PORT}`,
      timeout: 120_000,
    },
  ],
});
