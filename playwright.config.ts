import { defineConfig, devices } from "@playwright/test";

// SEO + release-readiness checks. See tests/README.md.
//   npm run build && npm run test:seo         → local production build (next start on :3100)
//   BASE_URL=https://www.nitricx.com npm run test:seo   → production (read-only requests)
const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "tests",
  timeout: 120_000,
  fullyParallel: false,
  workers: 2,
  reporter: [["list"], ["html", { open: "never", outputFolder: "test-results/report" }]],
  outputDir: "test-results/artifacts",
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    // HTTP-level checks on the raw server HTML (what crawlers get); no browser needed
    { name: "seo", testMatch: "seo/**/*.spec.ts" },
    { name: "desktop", testMatch: "e2e/**/*.spec.ts", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", testMatch: "e2e/**/*.spec.ts", use: { ...devices["Pixel 7"] } },
  ],
  // Starts the production server unless testing a remote BASE_URL. Requires `npm run build` first.
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "npx next start -p 3100", url: `${BASE_URL}/en`, reuseExistingServer: true, timeout: 60_000 },
});
