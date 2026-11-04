import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  reporter: "list",
  outputDir: "./test-results/e2e",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command:
      "DATA_SOURCE=mock next dev --turbopack --hostname 0.0.0.0 --port 3100",
    url: "http://127.0.0.1:3100/fr",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
