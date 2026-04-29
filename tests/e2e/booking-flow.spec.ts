/**
 * E2E: Flujo completo de creación de reserva manual via UI de staff.
 *
 * Cubre:
 * - Navegación a /staff/reservas/nueva
 * - Llenado del formulario con datos válidos
 * - Envío y verificación de éxito (redirect + banner)
 * - Comprobación de que la reserva aparece en el listado del día
 *
 * Nota: Los tests del agente IA (chat) son no deterministas por naturaleza.
 * Para testear el chat con el agente, usar mocks de la API de Gemini.
 * Ver: https://playwright.dev/docs/mock
 */
import { test, expect } from "@playwright/test";

// Helpers
function isoDate(date: Date) {
  return date.toISOString().split("T")[0];
}

function datetimeLocalValue(date: Date) {
  // "YYYY-MM-DDTHH:MM" — lo que espera <input type="datetime-local">
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

test.describe("Flujo de reserva — formulario manual de staff", () => {
  test("la página /staff/reservas/nueva está protegida por auth", async ({
    browser,
  }) => {
    // Contexto sin autenticación
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto("/staff/reservas/nueva");
    await page.waitForURL("**/login-staff**");
    expect(page.url()).toContain("/login-staff");
    await ctx.close();
  });

  test("el formulario valida campos obligatorios", async ({ page }) => {
    await page.goto("/staff/reservas/nueva");
    await expect(
      page.getByRole("heading", { name: /carga manual/i }),
    ).toBeVisible();

    // Intentar enviar sin completar campos requeridos
    // El browser HTML5 validation debería bloquear el submit
    const submitBtn = page.getByRole("button", { name: /crear reserva/i });
    await submitBtn.click();

    // La URL no debe cambiar (form no se envió)
    expect(page.url()).toContain("/staff/reservas/nueva");
  });

  test("crea una reserva manual y verifica que aparece en el listado", async ({
    page,
  }) => {
    // Fecha de mañana a las 21:00 (hora Argentina)
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    manana.setHours(21, 0, 0, 0);

    const nombreCliente = `Playwright Test ${Date.now()}`;
    const fechaStr = isoDate(manana);

    await page.goto("/staff/reservas/nueva");
    await expect(
      page.getByRole("heading", { name: /carga manual/i }),
    ).toBeVisible();

    // Llenar formulario
    await page.getByLabel(/nombre del cliente/i).fill(nombreCliente);
    await page.getByLabel(/personas/i).fill("2");
    await page.locator('[name="fechaHora"]').fill(datetimeLocalValue(manana));

    // Enviar
    const submitBtn = page.getByRole("button", { name: /crear reserva/i });
    await submitBtn.click();

    // Debe redirigir a /staff con banner de éxito
    await page.waitForURL("**/staff?nueva=1", { timeout: 20_000 });
    await expect(
      page.getByRole("status").filter({ hasText: /reserva creada/i }),
    ).toBeVisible();

    // Navegar al día de la reserva y verificar que aparece en el listado
    await page.goto(`/staff?fecha=${fechaStr}`);
    await expect(page.getByText(nombreCliente)).toBeVisible({ timeout: 10_000 });
  });
});
