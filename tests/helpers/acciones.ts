import { expect, Locator, Page } from "@playwright/test";

/**
 * Hace clic en un botón de envío solo cuando el formulario terminó de validar.
 *
 * 1. Espera a que el botón esté habilitado (atributo disabled / aria-disabled), hasta 15 s.
 * 2. Hace una pausa adicional, por si la página solo lo bloquea visualmente
 *    mientras valida los campos (el botón existe pero aún no responde al clic).
 */
export async function clicEnviar(page: Page, boton: Locator, pausaMs = 1500) {
  await expect(boton).toBeEnabled({ timeout: 15000 });
  await page.waitForTimeout(pausaMs);
  await boton.click();
}
