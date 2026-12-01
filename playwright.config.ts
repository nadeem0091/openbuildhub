import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests. Needs the local database (`npx supabase start`) and
 * .env.local filled in. Run: npx playwright test
 * Reuses a dev server that is already running on :3000, otherwise starts one.
 */
export default defineConfig({
  testDir: "tests/e2e",
  // Generous: the dev server compiles pages on first use, which is slow on a laptop.
  timeout: 180_000,
  expect: { timeout: 45_000 },
  fullyParallel: false,
  // One test at a time: on a laptop the dev server compiles pages on demand, and parallel runs starve it.
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
