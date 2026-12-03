import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e-auth',
  outputDir: './test-results-auth',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4176' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4176 --strictPort',
    url: 'http://127.0.0.1:4176',
    env: {
      VITE_SUPABASE_URL: 'https://fixture.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'test-publishable',
      VITE_TURNSTILE_SITE_KEY: 'fixture-site-key',
      VITE_ADMIN_PASSWORD_RECOVERY: 'true',
      VITE_ADMIN_PASSWORD_CHANGE: 'true',
      VITE_ADMIN_SESSION_LIMITS: 'true',
    },
  },
  projects: [
    { name: 'chromium', use: { channel: 'chrome', viewport: { width: 1200, height: 900 } } },
    { name: 'webkit-mobile', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  ],
})
