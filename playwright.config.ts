import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:8100',
    reducedMotion: 'reduce',
    launchOptions: { executablePath: process.env['CHROMIUM_PATH'] || undefined },
  },
  webServer: [{
    command: 'npm run start -- --host 127.0.0.1 --port 8100',
    url: 'http://127.0.0.1:8100',
    timeout: 60_000,
    reuseExistingServer: !process.env['CI'],
  }, {
    command: 'npm run start:server',
    env: { BATTLE_PORT: '8787', BATTLE_ORIGINS: 'http://127.0.0.1:8100' },
    url: 'http://127.0.0.1:8787/health',
    timeout: 30_000,
    reuseExistingServer: false,
  }, ...(process.env['TEST_PWA'] ? [{
    command: 'node server/web-preview.cjs',
    url: 'http://127.0.0.1:8110/',
    timeout: 10_000,
    reuseExistingServer: false,
  }] : [])],
});
