import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  testMatch:
    process.env.TEST_PRIVATE === "1"
      ? "**/live.spec.ts"
      : ["**/break-ui.spec.ts", "**/studio.spec.ts", "**/paper-prism.spec.ts"],
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3100",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    reducedMotion: "reduce",
  },
  webServer: {
    command: "pnpm start -p 3100",
    url: "http://127.0.0.1:3100",
    timeout: 90000,
  },
});
