import { defineConfig } from '@playwright/test';

/* Runs against the production build: `npm run build` first. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: 'http://localhost:3123', contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: 'npx next start -p 3123',
    url: 'http://localhost:3123/robots.txt',
    reuseExistingServer: false,
  },
});
