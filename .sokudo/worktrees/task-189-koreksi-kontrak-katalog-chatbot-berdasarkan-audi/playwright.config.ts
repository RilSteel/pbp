import { defineConfig, devices } from "@playwright/test";


const testUrl =
  process.env.TEST_DATABASE_URL ??
  "postgres://postgres:postgres@127.0.0.1:5433/fhreiz_test";

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", testMatch: /(buyer-journey|auth-.*|checkout|order-detail)\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "webhook", testMatch: /webhook.*\.spec\.ts/ },
  ],
  webServer: {
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      DATABASE_URL: testUrl,
      AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-dummy-auth-secret",
      AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID ?? "e2e-dummy-google-id",
      AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET ?? "e2e-dummy-google-secret",
      CRON_SECRET: process.env.CRON_SECRET ?? "e2e-dummy-cron-secret",
      NEXT_PUBLIC_APP_URL: "http://localhost:3100",
      RATE_LIMIT_IP_SALT: process.env.RATE_LIMIT_IP_SALT ?? "e2e-dummy-salt",
      MIDTRANS_SERVER_KEY: process.env.MIDTRANS_SERVER_KEY ?? "e2e-dummy-midtrans-key",
    },
  },
});
