import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e', fullyParallel: false, workers: 1, timeout: 30000,
  reporter: [['list'], ['json', { outputFile: 'artifacts/browser-results.json' }]],
  use: { baseURL: process.env.LIVE_URL || 'http://127.0.0.1:4173/dealer-order-desk/',
    viewport: {width: 1180, height: 820}, trace: 'retain-on-failure' },
  webServer: process.env.LIVE_URL ? undefined : { command: 'node scripts/preview.mjs', url: 'http://127.0.0.1:4173/dealer-order-desk/', reuseExistingServer: false },
});
