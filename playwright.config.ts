import { defineConfig, devices } from '@playwright/test'
import { PORTS } from './e2e/ports.mjs'

export default defineConfig({
  testDir: 'e2e',
  globalTeardown: './e2e/teardown.mjs',
  fullyParallel: true,
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORTS.frontend}`, channel: 'chrome', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' }, testMatch: 'pages.spec.ts' },
  ],
  webServer: [
    { command: 'node e2e/stack.mjs', url: `http://127.0.0.1:${PORTS.ready}`, timeout: 120_000 },
    { command: `npx vite build --outDir node_modules/.e2e-dist && npx vite preview --outDir node_modules/.e2e-dist --port ${PORTS.frontend} --strictPort`, url: `http://localhost:${PORTS.frontend}`, env: { VITE_DEV_API_TARGET: `http://localhost:${PORTS.backend}` }, timeout: 90_000 },
  ],
})
