import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:8100',
    reducedMotion: 'reduce',
    launchOptions: { executablePath: process.env['CHROMIUM_PATH'] || undefined },
  },
  webServer: {
    command: 'ionic serve --no-open --host 127.0.0.1 --port 8100',
    url: 'http://127.0.0.1:8100',
    timeout: 60_000,
    reuseExistingServer: !process.env['CI'],
  },
});
