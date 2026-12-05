import { defineConfig, devices } from "@playwright/test";

// With BASE_URL set (e.g. a Cloudflare preview), test that deployment.
// Without it, serve the static export in out/ with Cloudflare's local runtime,
// so the asset rules in wrangler.jsonc and public/_headers apply: run `next build` first.
const PORT = 4173;
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npx wrangler dev --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: false,
        env: { WRANGLER_SEND_METRICS: "false" },
      },
});
