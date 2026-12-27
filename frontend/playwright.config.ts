import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests against the production build (`npm run test:e2e` builds first).
 *
 * Each app below is the same build pointed at a different backend. The stub is a
 * separate process with invented data; the app itself has no mock mode.
 *
 *   ALL_BROWSERS=1          also run in Firefox and WebKit
 *   REAL_BACKEND_URL=http…  also analyze samples/ with a running PhishGuard
 *                           backend, which leaves five records in its database
 */
const STUB_PORT = 8190;
const APP_PORT = 3190;
const DOWN_APP_PORT = 3191;
const REAL_APP_PORT = 3192;
const realBackendUrl = process.env.REAL_BACKEND_URL;

const app = (port: number, backendUrl: string) => ({
  command: `npm run start -- -p ${port}`,
  url: `http://127.0.0.1:${port}/api/health`,
  env: {
    BACKEND_API_URL: backendUrl,
    BACKEND_READ_TIMEOUT_MS: "1500",
    BACKEND_ANALYZE_TIMEOUT_MS: "3000",
    MAX_UPLOAD_MB: "1",
    NEXT_TELEMETRY_DISABLED: "1",
  },
  reuseExistingServer: false,
});

const browser = (name: string, device: string) => ({
  name,
  use: { ...devices[device], baseURL: `http://127.0.0.1:${APP_PORT}` },
  testIgnore: ["backend-down.spec.ts", "real-backend.spec.ts"],
});

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  // The stub backend has one scenario at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  // Some tests visit every page at every width, which takes a slow computer a while.
  timeout: 60_000,
  expect: { timeout: 7_000 },
  metadata: { stubUrl: `http://127.0.0.1:${STUB_PORT}` },
  use: {
    locale: "en-GB",
    timezoneId: "Europe/Istanbul",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    browser("chromium", "Desktop Chrome"),
    ...(process.env.ALL_BROWSERS
      ? [browser("firefox", "Desktop Firefox"), browser("webkit", "Desktop Safari")]
      : []),
    {
      name: "backend-down",
      testMatch: "backend-down.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${DOWN_APP_PORT}` },
    },
    ...(realBackendUrl
      ? [
          {
            name: "real-backend",
            testMatch: "real-backend.spec.ts",
            use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${REAL_APP_PORT}` },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: `node tests/stub-backend/server.mjs ${STUB_PORT}`,
      url: `http://127.0.0.1:${STUB_PORT}/health`,
      reuseExistingServer: false,
    },
    app(APP_PORT, `http://127.0.0.1:${STUB_PORT}`),
    // Nothing listens on port 8199.
    app(DOWN_APP_PORT, "http://127.0.0.1:8199"),
    ...(realBackendUrl ? [app(REAL_APP_PORT, realBackendUrl)] : []),
  ],
});
