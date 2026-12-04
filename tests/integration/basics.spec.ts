import { test } from '@playwright/test';
import { newFormCar, newFormIf, newFormRefer } from '../jobs/forms';
import { pausaEntreFlujos } from '../helpers/acciones';

/**
 * Datos del escenario para el informe PDF:
 * - id: identificador que aparece en la tabla de escenarios.
 * - historia: agrupa el Gherkin; su Como/Quiero/Para se define en reporters/reporte.config.ts.
 * - tag: etiquetas (deben empezar por @). También sirven para filtrar: npx playwright test --grep @regresion
 */
const escenario = (id: string, historia: string, tags: string[] = ['@regresion', '@web']) => ({
  tag: tags,
  annotation: [
    { type: 'id', description: id },
    { type: 'historia', description: historia },
  ],
});

test.describe("Flujos basicos, Muevelo", () => {
    // Un flujo a la vez y en orden (el ambiente falla con envíos simultáneos),
    // pero si uno falla los siguientes se ejecutan igual (a diferencia de describe.serial).
    test.describe.configure({ mode: "default" });

    // Pausa tras cada flujo: el sitio bloquea envíos muy seguidos ("demasiadas solicitudes").
    // Se ajusta con PAUSA_ENTRE_FLUJOS_S (0 = sin pausa). Si aun así aparece el aviso, clicEnviar espera y reenvía.
    test.afterEach(async () => {
      await pausaEntreFlujos();
    });

    test('Formulario Muevelo para Conductor, Carro 1 y 24 cuotas', escenario('MUV-001', 'Cotización de vehículo'), async ({ page }) => {
      await newFormCar(page, 1, 1, 24);
    });

    test('Formulario Muevelo para Comerciante, Carro 2 y 36 cuotas', escenario('MUV-002', 'Cotización de vehículo'), async ({ page }) => {
      await newFormCar(page, 2, 2, 36);
    });

    test('Formulario Muevelo para MicroEmpresario, Carro 3 y 48 cuotas', escenario('MUV-003', 'Cotización de vehículo'), async ({ page }) => {
      await newFormCar(page, 3, 3, 48);
    });

    test('Formulario Muevelo para Movilidad Propia, Carro 1 y 60 cuotas', escenario('MUV-004', 'Cotización de vehículo'), async ({ page }) => {
      await newFormCar(page, 1, 4, 60);
    });

    test('Formulario Muevelo comprobacion de Requisitos Base', escenario('MUV-005', 'Validación de requisitos'), async ({ page }) => {
      await newFormIf(page, 2, 8, true, 4, false);
    });

    // Modulo deshabilitado temporalmente por ajustes
    // test('Formulario Muevelo para Referido', escenario('MUV-006', 'Referidos'), async ({ page }) => {
    //   await newFormRefer(page);
    // });

});
