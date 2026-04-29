/**
 * Setup de autenticación para Playwright.
 * Hace login como staff una sola vez y guarda el estado de sesión
 * para que los tests no repitan el proceso de auth.
 *
 * Requiere: STAFF_PASSWORD en el entorno (mismo valor que .env).
 */
import { test as setup, expect } from "@playwright/test";
import path from "path";

const AUTH_FILE = path.join(__dirname, ".auth/staff.json");

setup("autenticar como staff", async ({ page }) => {
  const password = process.env.STAFF_PASSWORD;
  if (!password) {
    throw new Error(
      "STAFF_PASSWORD no está definido en el entorno. Agregalo a .env o al entorno de CI.",
    );
  }

  await page.goto("/login-staff");

  // Verificar que la página de login cargó
  await expect(page.getByRole("heading", { name: /login privado/i })).toBeVisible();

  await page.getByLabel(/contraseña/i).fill(password);
  await page.getByRole("button", { name: /ingresar/i }).click();

  // Esperar redirección al panel
  await page.waitForURL("**/staff", { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: /reservas/i })).toBeVisible();

  // Guardar estado de sesión (cookie staff_session)
  await page.context().storageState({ path: AUTH_FILE });
});
