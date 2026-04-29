import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E config.
 *
 * Variables de entorno requeridas para los tests:
 *   STAFF_PASSWORD  — contraseña del panel staff (misma que en .env)
 *   BASE_URL        — (opcional) base URL, default http://localhost:3000
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [["html", { open: "never" }], ["line"]],

  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    // Proyecto de setup: hace login y guarda el estado de sesión
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
    },

    // Tests que requieren autenticación staff
    {
      name: "staff-chrome",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "tests/e2e/.auth/staff.json",
      },
      dependencies: ["setup"],
    },
  ],

  // Levanta Next.js en dev si no está corriendo (solo para desarrollo local)
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
