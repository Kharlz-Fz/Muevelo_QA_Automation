import { BASE_URL } from "../helpers/env";
import { expect } from "@playwright/test";
import { paso } from "../helpers/evidence";
import { clicEnviar } from "../helpers/acciones";
/**
 * Tarjetas del carrusel de vehículos. No tienen un atributo propio (data-testid),
 * así que se reconocen por la etiqueta de combustible que todas muestran;
 * ningún otro botón de la página la tiene.
 */
const COMBUSTIBLE = /Híbrido|Eléctrico|Gasolina|Diésel|Diesel/i;

function tarjetaVehiculo(page: any, posicion: number) {
  return page.getByRole("button", { name: COMBUSTIBLE }).nth(posicion - 1);
}

/** Primera línea de la tarjeta = marca y modelo (p. ej. "Suzuki Dzire"). */
async function nombreVehiculo(tarjeta: any): Promise<string> {
  const texto: string = await tarjeta.innerText();
  return texto.split("\n")[0].trim();
}

// const usuarios = {
//     "Conductor": 1,
//     "Comerciante": 2,
//     "Microempresario": 3,
//     "Movilidad propia": 4,
// };

export async function newFormCar(
  page: any,
  car: number,
  userType: number,
  numberCuotes: number,
) {
  const url = BASE_URL;
  const userTypeLabel =
    userType === 1
      ? "Conductor"
      : userType === 2
        ? "Comerciante"
        : userType === 3
          ? "Microempresario"
          : "Movilidad propia";
  // ── Plantilla Gherkin ─────────────────────────────────────────────
  // Cada `paso` es una línea del Gherkin en el PDF y el pie de su captura.
  // Ajusta los textos entre comillas; empieza cada uno con Dado / Cuando / Entonces / Y.
  await paso(page, "Dado que el usuario abre el sitio de Muevelo", async () => {
    await page.goto(url);
  });

  // `car` es la posición de la tarjeta en el carrusel (1 = primera), no el nombre:
  // si cambian los vehículos, el test sigue funcionando y el PDF muestra el nombre actual.
  const vehiculo = tarjetaVehiculo(page, car);
  const carLabel = await nombreVehiculo(vehiculo);

  await paso(
    page,
    `Cuando elige el vehículo "${carLabel}" y solicita el canon`,
    async () => {
      await vehiculo.click();
      await page.getByRole("button", { name: "Quiero este canon" }).click();
    },
  );

  await paso(page, "Y diligencia sus datos personales", async () => {
    await page
      .getByRole("textbox", { name: "Ej: Juan", exact: true })
      .fill("User");
    await page.getByRole("textbox", { name: "Ej: Ramírez" }).fill("QA");
    await page
      .getByRole("textbox", { name: "Ej: 3001234567" })
      .fill("3216549870");
    await page
      .getByRole("textbox", { name: "Ej: juan@email.com" })
      .fill("test@qa.com");
  });

  await paso(
    page,
    `Y selecciona el plazo de ${numberCuotes} meses y el perfil "${userTypeLabel}"`,
    async () => {
      await page
        .getByRole("combobox")
        .filter({ hasText: "Selecciona..." })
        .click();
      await page.getByRole("option", { name: `${numberCuotes} meses` }).click();
      // El combobox viene con "Conductor" seleccionado por defecto
      await page.getByRole("combobox").filter({ hasText: "Conductor" }).click();
      await page
        .getByRole("option", { name: userTypeLabel, exact: true })
        .click();
      await page
        .getByRole("textbox", { name: "Ej: Trabajar con Uber, llevar" })
        .fill("Test QA");
    },
  );

  await paso(
    page,
    "Y agrega comentarios y acepta la política de datos",
    async () => {
      await page
        .getByRole("textbox", { name: "Déjanos tus comentarios o" })
        .fill("Msj QA");
      await page
        .getByRole("checkbox", { name: "Acepto la Política de" })
        .click();
      await page.getByRole("button", { name: "Acepto" }).click();
      await page
        .getByRole("checkbox", { name: "Acepto los Términos y" })
        .check();
    },
  );

  // Sin captura: la pantalla está en transición mientras se envía
  await paso(
    page,
    "Cuando envía el formulario de cotización",
    async () => {
      await clicEnviar(
        page,
        page.getByRole("button", { name: "Cotizar mi carro" }),
      );
    },
    { captura: false },
  );

  await paso(
    page,
    "Entonces visualiza la confirmación de envío del formulario",
    async () => {
      // "Volver al inicio" solo aparece en la pantalla de envío exitoso: si el envío falla, no aparece y el paso falla
      await expect(
        page.getByRole("button", { name: "Volver al inicio" }),
      ).toBeVisible({ timeout: 15000 });
    },
  );

  await page.getByRole("button", { name: "Volver al inicio" }).click();
}

// const docType = {
//     "Cédula de ciudadanía": 1,
//     "NIT": 2,
//     "Pasaporte": 3,
//     "Cédula de extranjería": 4,
//     };

/**
 * Opción de una lista desplegable (ya abierta) según su posición, sin contar la opción
 * comodín (p. ej. "Aún no sé"). Si la posición no existe, devuelve la opción comodín.
 */
async function opcionPorPosicion(page: any, posicion: number, comodin: string) {
  await page.getByRole("option").first().waitFor();
  const opciones = page.getByRole("option").filter({ hasNotText: comodin });
  const total: number = await opciones.count();
  return posicion >= 1 && posicion <= total
    ? opciones.nth(posicion - 1)
    : page.getByRole("option", { name: new RegExp(comodin) });
}

// const userType = {
//     "Soy conductor de aplicación (": 1,
//     "Soy comerciante / Transporte": 2,
//     "Soy microempresario / Negocio": 3,
//     "Movilidad propia / Familia": 4,
// };

export async function newFormIf(
  page: any,
  docType: number = 1,
  carType: number = 1,
  parking: boolean = true,
  userType: number = 1,
  hasAvalist: boolean = false,
) {
  const url = BASE_URL;
  const docTypeLabel =
    docType === 1
      ? "Cédula de ciudadanía"
      : docType === 2
        ? "NIT"
        : docType === 3
          ? "Pasaporte"
          : "Cédula de extranjería";
  const userTypeLabel =
    userType === 1
      ? "Conductor"
      : userType === 2
        ? "Comerciante"
        : userType === 3
          ? "Microempresario"
          : "Movilidad propia";
  const reciboPath = "data/Prueba2.pdf";
  const documentoPath = "data/Prueba2.pdf";

  await paso(page, "Dado que el usuario abre el sitio de Muevelo", async () => {
    await page.goto(url);
  });

  await paso(
    page,
    'Cuando selecciona la opción "Ver si califico"',
    async () => {
      await page.getByRole("button", { name: "Ver si califico" }).click();
    },
  );

  await paso(
    page,
    `Y diligencia sus datos personales con ${docTypeLabel}`,
    async () => {
      await page
        .getByRole("textbox", { name: "Ej: Juan", exact: true })
        .fill("User");
      await page.getByRole("textbox", { name: "Ej: Ramírez" }).fill("QA");
      await page.getByRole("combobox").first().click();
      await page.getByRole("option", { name: docTypeLabel }).click();
      await page
        .getByRole("textbox", { name: "Ej: 1020304050" })
        .fill("187654320");
      await page
        .getByRole("textbox", { name: "Ej: 3001234567" })
        .fill("3336543210");
      await page
        .getByRole("textbox", { name: "Ej: juan@email.com" })
        .fill("test@qa.co");
    },
  );

  await paso(
    page,
    "Y registra su fecha de nacimiento y dirección",
    async () => {
      await page.getByRole("button", { name: "DD/MM/AAAA" }).click();
      await page.getByRole("combobox").filter({ hasText: "2005" }).click();
      await page.getByRole("option", { name: "2000" }).click();
      await page.getByRole("button", { name: "Mes anterior" }).click();
      await page.getByRole("button", { name: "Mes anterior" }).click();
      await page.getByRole("gridcell", { name: "1" }).nth(1).click();
      await page
        .getByRole("textbox", { name: "Ej: Cra 57a # 4B-60, apto 301" })
        .fill("Cl 1 2 3");
    },
  );

  // `carType` es la posición en la lista de vehículos (1 = primero). Se abre la lista
  // antes del paso para leer el nombre actual: el catálogo cambia y así el test no se rompe.
  // Una posición fuera de la lista elige "Aún no sé / Quiero asesoría".
  const comboVehiculo = page.getByRole("combobox").nth(1);
  // La lista se llena desde el servidor: mientras dice "Cargando..." no despliega opciones
  await expect(comboVehiculo).not.toContainText("Cargando", { timeout: 15000 });
  await comboVehiculo.click();
  const opcionVehiculo = await opcionPorPosicion(page, carType, "Aún no sé");
  const carTypeLabel = (await opcionVehiculo.innerText()).trim();

  await paso(
    page,
    `Y elige el vehículo "${carTypeLabel}", ${parking ? "con" : "sin"} parqueadero y perfil "${userTypeLabel}"`,
    async () => {
      await opcionVehiculo.click();
      await page.getByRole("combobox").nth(2).click();
      await page.getByRole("option", { name: parking ? "Sí" : "No" }).click();
      await page.getByRole("combobox").nth(3).click();
      await page.getByRole("option", { name: userTypeLabel }).click();
    },
  );

  await paso(page, "Y describe cómo genera sus ingresos", async () => {
    await page
      .getByRole("textbox", { name: "Cuéntanos cómo generas" })
      .fill("QA");
    await page.getByRole("textbox", { name: "Ej: 1800000" }).fill("100000");
  });

  await paso(
    page,
    "Y adjunta su recibo y su documento de identidad",
    async () => {
      const [reciboChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page
          .getByRole("button", { name: "Sube tu recibo más reciente (" })
          .click(),
      ]);
      await reciboChooser.setFiles(reciboPath);

      const [documentoChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page
          .getByRole("button", { name: "Sube tu documento por ambas" })
          .click(),
      ]);
      await documentoChooser.setFiles(documentoPath);
    },
  );

  await paso(
    page,
    hasAvalist
      ? "Y registra los datos de su avalista"
      : "Y indica que no cuenta con avalista",
    async () => {
      await page
        .getByRole("combobox")
        .filter({ hasText: "Selecciona…" })
        .click();
      await page
        .getByRole("option", { name: hasAvalist ? "Sí" : "No" })
        .click();
      if (hasAvalist) {
        await page
          .getByRole("textbox", { name: "Ej: Ricardo José Moreno" })
          .fill("QA");
        await page.locator('input[name="guarantorPhone"]').fill("3008975640");
      }
    },
  );

  await paso(
    page,
    "Y acepta las autorizaciones y la política de datos",
    async () => {
      await page
        .getByRole("checkbox", { name: "Confirmo que mi socio /" })
        .check();
      await page
        .getByRole("checkbox", { name: "Acepto la Política de" })
        .click();
      await page.getByRole("button", { name: "Acepto" }).click();
      await page
        .getByRole("checkbox", { name: "Acepto los Términos y" })
        .check();
    },
  );

  // Sin captura: la pantalla está en transición mientras se envía
  await paso(
    page,
    "Cuando envía el formulario de verificación",
    async () => {
      await clicEnviar(
        page,
        page.getByRole("button", { name: "Ver si califico" }),
      );
    },
    { captura: false },
  );

  await paso(
    page,
    "Entonces visualiza la confirmación de que su solicitud quedó enviada para revisión",
    async () => {
      // "Volver al inicio" solo aparece en la pantalla de envío exitoso: si el envío falla, no aparece y el paso falla
      await expect(
        page.getByRole("button", { name: "Volver al inicio" }),
      ).toBeVisible({
        timeout: 15000,
      });
    },
  );

  await page.getByRole("button", { name: "Volver al inicio" }).click();
}

export async function newFormRefer(page: any) {
  const url = BASE_URL;

  await paso(page, "Dado que el usuario abre el sitio de Muevelo", async () => {
    await page.goto(url);
  });

  await paso(page, 'Cuando selecciona la opción "Pasar el dato"', async () => {
    await page.getByRole("link", { name: "Pasar el dato" }).click();
  });

  await paso(page, "Y diligencia sus datos de contacto", async () => {
    await page.getByRole("textbox", { name: "Ej: Andrés" }).fill("User");
    await page.getByRole("textbox", { name: "Ej: Sanchez" }).fill("QA");
    await page
      .getByRole("textbox", { name: "Ej: 3001234567" })
      .fill("3213223456");
    await page
      .getByRole("textbox", { name: "Ej: andres@email.com" })
      .fill("test@qaaaa.com");
  });

  await paso(
    page,
    "Y diligencia los datos de la persona referida",
    async () => {
      await page
        .getByRole("textbox", { name: "Ej: Luis Miguel Díaz" })
        .fill("QA referido");
      await page
        .getByRole("textbox", { name: "Ej: 3201234567" })
        .fill("3004005000");
      await page.getByRole("combobox").click();
      await page.getByRole("option", { name: "Bogotá" }).click();
    },
  );

  await paso(
    page,
    "Y agrega comentarios y acepta la política de datos",
    async () => {
      await page
        .getByRole("textbox", { name: "Déjanos tus comentarios o" })
        .fill("Test QA");
      await page
        .getByRole("checkbox", { name: "Acepto la Política de" })
        .check();
    },
  );

  // Sin captura: la pantalla está en transición mientras se envía
  await paso(
    page,
    "Cuando envía el formulario de referido",
    async () => {
      await clicEnviar(
        page,
        page.getByRole("button", { name: "Pasar el dato" }),
      );
    },
    { captura: false },
  );

  // La captura se toma aquí, con la confirmación en pantalla (antes de volver al inicio)
  await paso(
    page,
    "Entonces visualiza la confirmación de envío del formulario de referido",
    async () => {
      // "Volver al inicio" solo aparece en la pantalla de envío exitoso: si el envío falla, no aparece y el paso falla
      await expect(
        page.getByRole("button", { name: "Volver al inicio" }),
      ).toBeVisible({
        timeout: 15000,
      });
    },
  );

  await page.getByRole("button", { name: "Volver al inicio" }).click();
}
