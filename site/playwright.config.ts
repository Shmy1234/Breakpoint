import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://127.0.0.1:3100",
    channel: process.env.PW_CHANNEL || (process.platform === "win32" ? "chrome" : undefined),
    trace: "off"
  }
});
