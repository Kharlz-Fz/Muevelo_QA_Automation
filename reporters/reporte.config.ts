/**
 * Textos y datos del informe PDF que no salen de la ejecución.
 * Edita este archivo para ajustar el informe sin tocar el reporter.
 */
export const reporteConfig = {
  titulo: "Reporte de Ejecución de Pruebas Automatizadas",
  proyecto: "Muevelo WEB",
  logo: "docs/media/simon.png",

  // Se pueden pasar al ejecutar: APP_VERSION=1.4.0 RELEASE="Sprint 12" npm run regresion
  versionApp: process.env.APP_VERSION ?? "N/D",
  release: process.env.RELEASE ?? "N/D",

  /**
   * Encabezado "Feature" del Gherkin para cada historia de usuario.
   * La clave debe coincidir con la anotación "historia" de cada test en basics.spec.ts.
   */
  historias: {
    "Cotización de vehículo": {
      como: "persona interesada en un vehículo de Muevelo",
      quiero: "cotizar un vehículo eligiendo el plazo y mi perfil",
      para: "recibir una propuesta de cuota acorde a mi necesidad",
    },
    "Validación de requisitos": {
      como: "persona interesada en financiar un vehículo",
      quiero: "enviar mis datos y documentos para revisión",
      para: "que un asesor evalúe mi solicitud y me confirme si califico",
    },
    "Referidos": {
      como: "persona que conoce a un posible cliente",
      quiero: "pasar sus datos de contacto",
      para: "que Muevelo lo contacte",
    },
  } as Record<string, { como: string; quiero: string; para: string }>,

  // Sección 6. Observaciones y cierre
  observaciones: {
    fueraDeAlcance:
      "Inicio de sesión y módulo administrador: desplegados, pero solo accesibles con cuentas con permisos correspondientes.",
    riesgos:
      "Los formularios se envían con datos ficticios al ambiente de pruebas. El ambiente puede requerir red corporativa.",
    anexos: "Reporte HTML de Playwright (playwright-report/), trazas (test-results/) y este PDF.",
    revisadoPor: "Pendiente",
    decision: "Pendiente de revisión",
  },
};
