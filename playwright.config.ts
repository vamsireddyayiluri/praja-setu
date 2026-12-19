import { defineConfig, devices } from "@playwright/test";
import { getKenpathTestTarget, isLoopback } from "./scripts/kenpath-test-target.mjs";

const PORT = process.env.PORT ?? "3000";
const workflowTarget = getKenpathTestTarget();
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;
if (workflowTarget && !isLoopback(new URL(baseURL)))
  throw new Error("Run the test app on loopback.");

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL,
    trace: "on-first-retry",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run build && npm run start -- --hostname 127.0.0.1",
    url: baseURL,
    reuseExistingServer: !process.env.CI && !workflowTarget,
    timeout: 120_000,
    env: workflowTarget
      ? {
          NEXT_PUBLIC_SUPABASE_URL: workflowTarget.url,
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: workflowTarget.publishableKey,
          SUPABASE_SERVICE_ROLE_KEY: "",
          KENPATH_TEST_SERVICE_KEY: "",
          KENPATH_TEST_DATABASE_URL: "",
          OPENAI_API_KEY: "",
        }
      : {},
  },
});
