import { expect, Locator, Page, test } from "@playwright/test";

/**
 * Límite de solicitudes del sitio: si se envían formularios muy seguidos, la página muestra
 * "Hiciste demasiadas solicitudes seguidas. Espera un minuto e inténtalo de nuevo."
 * Ambos tiempos se pueden ajustar con variables de entorno (en segundos).
 */
const AVISO_LIMITE = /demasiadas solicitudes/i;
const ESPERA_LIMITE_MS = Number(process.env.ESPERA_LIMITE_S ?? 65) * 1000;
const REINTENTOS_POR_LIMITE = 2;
export const PAUSA_ENTRE_FLUJOS_MS = Number(process.env.PAUSA_ENTRE_FLUJOS_S ?? 20) * 1000;

/**
 * Hace clic en un botón de envío solo cuando el formulario terminó de validar.
 *
 * 1. Espera a que el botón esté habilitado (atributo disabled / aria-disabled), hasta 15 s.
 * 2. Hace una pausa adicional, por si la página solo lo bloquea visualmente
 *    mientras valida los campos (el botón existe pero aún no responde al clic).
 * 3. Si el sitio responde con el aviso de "demasiadas solicitudes", espera a que pase
 *    el bloqueo y vuelve a enviar (hasta 2 veces). Si sigue bloqueado, falla con un
 *    mensaje claro en el informe en lugar de un timeout genérico.
 */
export async function clicEnviar(page: Page, boton: Locator, pausaMs = 1500) {
  const aviso = page.getByText(AVISO_LIMITE).first();
  const exito = page.getByRole("button", { name: "Volver al inicio" });

  // Un aviso que ya está en pantalla (de solicitudes anteriores) bloquearía este envío
  if (await aviso.isVisible()) await esperarFinDelBloqueo(page, aviso);

  for (let intento = 0; ; intento++) {
    await expect(boton).toBeEnabled({ timeout: 15000 });
    await page.waitForTimeout(pausaMs);
    await boton.click();

    // Lo que aparezca primero: la pantalla de éxito o el aviso de límite
    const resultado = await Promise.race([
      aviso.waitFor({ state: "visible", timeout: 10000 }).then(() => "limite", () => "nada"),
      exito.waitFor({ state: "visible", timeout: 10000 }).then(() => "exito", () => "nada"),
    ]);
    // Éxito, o ninguno de los dos: el paso "Entonces" verifica la confirmación
    if (resultado !== "limite") return;

    if (intento >= REINTENTOS_POR_LIMITE) {
      throw new Error(
        "El ambiente bloqueó el envío por límite de solicitudes (\"Hiciste demasiadas solicitudes seguidas\"), " +
          `incluso tras esperar ${REINTENTOS_POR_LIMITE} veces. No es un error del formulario.`,
      );
    }
    await esperarFinDelBloqueo(page, aviso);
  }
}

/** Espera a que el sitio levante el bloqueo, ampliando el timeout del test para que la espera no lo agote. */
async function esperarFinDelBloqueo(page: Page, aviso: Locator) {
  console.log(`[límite de solicitudes] ${test.info().title}: esperando ${ESPERA_LIMITE_MS / 1000} s antes de reenviar`);
  test.info().setTimeout(test.info().timeout + ESPERA_LIMITE_MS + 30000);
  await page.waitForTimeout(ESPERA_LIMITE_MS);
  await aviso.waitFor({ state: "hidden", timeout: 30000 }).catch(() => {});
}

/** Pausa entre flujos para no llegar al límite de solicitudes del sitio. Usar en afterEach. */
export async function pausaEntreFlujos() {
  if (PAUSA_ENTRE_FLUJOS_MS <= 0) return;
  test.info().setTimeout(test.info().timeout + PAUSA_ENTRE_FLUJOS_MS);
  await new Promise((r) => setTimeout(r, PAUSA_ENTRE_FLUJOS_MS));
}
