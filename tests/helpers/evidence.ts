import { test, Page } from "@playwright/test";

/**
 * Agrupa acciones en un paso con nombre de negocio. El nombre aparece en el PDF
 * como línea del Gherkin y como pie de la captura de evidencia.
 *
 * Nombra los pasos en formato Gherkin: "Dado que...", "Cuando...", "Entonces...", "Y...".
 * Usa { captura: false } en pasos donde la pantalla está en transición (p. ej. al enviar).
 */
export async function paso(
  page: Page,
  nombre: string,
  accion: () => Promise<void>,
  opciones: { captura?: boolean } = {},
) {
  await test.step(nombre, async () => {
    await accion();
    if (opciones.captura === false) return;
    await test.info().attach(nombre, {
      // Solo la parte visible de la pantalla, en JPEG al 70% para que el PDF no pese demasiado
      body: await page.screenshot({ type: "jpeg", quality: 70 }),
      contentType: "image/jpeg",
    });
  });
}
