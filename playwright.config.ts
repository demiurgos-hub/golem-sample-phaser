import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  workers: 1,
  timeout: 65_000,
  expect: { timeout: 8_000 },
  reporter: 'list',
  use: { viewport: { width: 1280, height: 720 }, screenshot: 'only-on-failure' },
})
