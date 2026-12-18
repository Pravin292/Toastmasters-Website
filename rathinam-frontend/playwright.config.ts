import { defineConfig } from '@playwright/test';

// Run against a live stack started with ../scripts/dev.sh:
//   FRONTEND_URL=http://localhost:5174 PW_CHANNEL=chrome npx playwright test
// PW_CHANNEL=chrome uses an installed Google Chrome, so nothing has to be downloaded.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    channel: process.env.PW_CHANNEL || undefined,
    trace: 'retain-on-failure',
    // Software WebGL, so the 3D scenes also draw on machines and CI runners without a GPU.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
});
