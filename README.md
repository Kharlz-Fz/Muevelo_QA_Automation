<div align="center">
  <img src="docs/media/simon.png" alt="Simon Logo" width="400"/>

  <h1>Muevelo · Test Automation</h1>

  <p><strong>Suite de pruebas automatizadas E2E para la plataforma Muevelo</strong></p>

  <p>
    <a href="#"><img src="https://img.shields.io/badge/Department-Simon-0052CC?style=for-the-badge" alt="Simon"></a>
    <a href="#"><img src="https://img.shields.io/badge/Project_Type-QA_Automation-FFD700?style=for-the-badge&logoColor=black" alt="QA Automation"></a>
    <a href="#"><img src="https://img.shields.io/badge/Status-Active-green?style=for-the-badge" alt="Status"></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Playwright-1.58-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Node.js-LTS-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/CI-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="CI" />
  </p>

  <h4>
    <a href="#quick-start">Quick Start</a> •
    <a href="#estructura-del-proyecto">Estructura</a> •
    <a href="#ejecución-de-pruebas">Ejecución</a> •
    <a href="#reportes">Reportes</a> •
    <a href="#próximos-pasos">Próximos pasos</a>
  </h4>
</div>

---

> [!IMPORTANT]
> **Contexto Simon:** Este repositorio contiene pruebas sobre entornos internos de Muevelo. Las credenciales y URLs de los ambientes están sujetas a las políticas de seguridad de la organización y **nunca** deben subirse al repositorio. El archivo `.env` está excluido en `.gitignore`.

## Descripción General

Este repositorio contiene la suite de pruebas automatizadas de **Muevelo**, una plataforma de cotización y financiación de vehículos por cuotas dirigida a conductores, comerciantes, microempresarios y personas que buscan movilidad propia. Su objetivo es validar de forma continua los flujos críticos del negocio (cotizar un vehículo, verificar si el usuario califica y referir a un tercero), detectar regresiones antes de cada despliegue y reducir el esfuerzo de pruebas manuales.

### Características Clave
* **Pruebas E2E con Playwright:** Se ejecutan en Chromium (Desktop Chrome).
* **Informe PDF para negocio:** Cada regresión genera un informe con resumen de indicadores, escenarios en Gherkin y capturas de evidencia de cada paso.
* **Configuración centralizada:** La URL del ambiente y los usuarios se leen del archivo `.env` a través de [`tests/helpers/env.ts`](tests/helpers/env.ts). Para cambiar de ambiente solo se edita ese archivo.
* **Ejecución bajo demanda en GitHub Actions:** Cualquier persona con acceso al repositorio puede lanzar la regresión y descargar el informe PDF sin clonar el proyecto.

### Cobertura actual
| ID | Historia de usuario | Escenario | Estado |
|----|---------------------|-----------|--------|
| MUV-001 | Cotización de vehículo | Conductor, carro 1, 24 cuotas | ✅ |
| MUV-002 | Cotización de vehículo | Comerciante, carro 2, 36 cuotas | ✅ |
| MUV-003 | Cotización de vehículo | Microempresario, carro 3, 48 cuotas | ✅ |
| MUV-004 | Cotización de vehículo | Movilidad propia, carro 1, 60 cuotas | ✅ |
| MUV-005 | Validación de requisitos ("Ver si califico") | Envío de datos y documentos para revisión de un asesor | ✅ |
| MUV-006 | Referidos ("Pasar el dato") | Envío de los datos de un referido | ✅ |
| — | Inicio de sesión y módulo administrador | En desarrollo en el producto; aún no desplegado en el ambiente de pruebas | ⏳ Pendiente |

La regresión está en [`tests/integration/basics.spec.ts`](tests/integration/basics.spec.ts).

---

## Quick Start

### Prerrequisitos
* Node.js LTS
* npm
* Acceso a las URLs y credenciales de los ambientes de Muevelo

### Instalación
1. **Clonar el repo:**
   ```bash
   git clone [url-del-repo]
   cd pruebas-muv
   ```
2. **Instalar dependencias:**
   ```bash
   npm ci
   ```
3. **Instalar el navegador de Playwright:**
   ```bash
   npx playwright install --with-deps chromium
   ```
4. **Configurar variables de entorno:** crea un archivo `.env` en la raíz del proyecto:
   ```env
   # Obligatoria: URL del ambiente contra el que corren las pruebas
   BASE_URL=https://[ambiente-de-muevelo]

   # Usuario administrador
   USER_EMAIL=
   USER_PASSWORD=

   ```
5. **Ejecutar la regresión:**
   ```bash
   npm run regresion
   ```
   Al terminar, la consola muestra la ruta del informe PDF generado en `pdf-report/`.

> [!NOTE]
> `BASE_URL` es obligatoria: si falta, las pruebas fallan con el mensaje `Falta la variable de entorno BASE_URL en el archivo .env`. Las credenciales de administrador y cliente están reservadas para los flujos autenticados que aún no se automatizan.

---

## Estructura del Proyecto

```
├── .github/workflows/
│   └── playwright.yml        # Regresión bajo demanda en GitHub Actions + informe PDF como artefacto
├── data/
│   └── Prueba2.pdf           # Documento de prueba que se adjunta en "Ver si califico"
├── docs/media/               # Imágenes del README y logo del informe PDF
├── reporters/
│   ├── pdf-reporter.ts       # Genera el informe PDF al final de cada ejecución
│   └── reporte.config.ts     # Textos del informe: historias de usuario, observaciones, logo
├── tests/
│   ├── helpers/
│   │   ├── env.ts            # Carga y validación de variables del .env
│   │   ├── evidence.ts       # paso(): agrupa acciones en un paso Gherkin y captura la evidencia
│   │   └── acciones.ts       # clicEnviar(): clic en botones de envío tras la validación del formulario
│   ├── integration/
│   │   └── basics.spec.ts    # Regresión: escenarios MUV-001 a MUV-006 (ID, historia, etiquetas)
│   └── jobs/
│       ├── forms.ts          # Pasos de los formularios (cotización, califico, referido)
│       └── forms.spec.ts     # Casos individuales de los formularios (uso en desarrollo)
├── pdf-report/               # Informes PDF generados (no se versiona)
├── playwright.config.ts      # Configuración de Playwright y reporters
├── tsconfig.json
└── package.json
```

> [!TIP]
> Guarda en `data/` solo archivos que consumen las pruebas. Las imágenes y recursos de documentación van en `docs/media/`.

---

## Ejecución de Pruebas

| Comando | Descripción |
|---------|-------------|
| `npm run regresion` | Ejecuta la regresión (`tests/integration`) y genera el informe PDF |
| `npx playwright test --ui` | Abre el modo UI interactivo |
| `npx playwright test --headed` | Ejecuta con el navegador visible |
| `npx playwright test -g "Referido"` | Ejecuta las pruebas cuyo nombre coincide |
| `npx playwright test --grep @regresion` | Ejecuta las pruebas con una etiqueta |
| `npx playwright test --debug` | Modo depuración con Playwright Inspector |
| `npx playwright codegen [BASE_URL]` | Graba interacciones y genera código |

> [!WARNING]
> `npx playwright test` sin ruta ejecuta también `tests/jobs/forms.spec.ts`, que repite los mismos flujos: el informe saldría duplicado. Para la regresión usa siempre `npm run regresion`.

### Configuración relevante (`playwright.config.ts`)
| Opción | Valor | Motivo |
|--------|-------|--------|
| `timeout` | 60 s | Los formularios incluyen varias subidas de archivo y navegaciones |
| `retries` | 1 en CI / 0 local | Mitiga fallos intermitentes; el informe marca estos casos como «Exitoso (en reintento)» |
| `workers` | 1 en CI | Ejecución secuencial en el pipeline |
| `slowMo` | 200 ms | Da tiempo a la página entre acciones |
| `screenshot` | `only-on-failure` | La pantalla del fallo aparece en el informe PDF |
| `trace` | `on-first-retry` | El trace se genera solo al reintentar, es decir, en CI |
| `reporter` | `html` + `pdf-reporter` | Reporte interactivo para el equipo técnico e informe PDF para negocio |

> [!IMPORTANT]
> El ambiente falla con envíos simultáneos. Por eso `basics.spec.ts` usa `test.describe.configure({ mode: "default" })`: los escenarios corren **uno a la vez y en orden**, y si uno falla los siguientes se ejecutan igual (a diferencia de `describe.serial`, que los omitiría).

### Ejecutar contra otro ambiente
Cambia `BASE_URL` en el archivo `.env` y vuelve a ejecutar la suite.

---

## Reportes

### Informe PDF (negocio)
Cada ejecución genera `pdf-report/informe-ejecucion_AAAA-MM-DD_HH-mm.pdf` con:

1. **Encabezado:** ambiente, versión de la APP, dispositivo, fecha, duración, commit y quién ejecutó.
2. **Resumen de indicadores:** ejecutados, exitosos, fallidos y tasa de éxito.
3. **Tabla de escenarios:** ID, historia de usuario, etiquetas, duración y resultado.
4. **Escenarios Gherkin:** generados a partir de los nombres de los pasos.
5. **Evidencias:** captura de cada paso; si un escenario falla, el paso exacto, el motivo y la pantalla en ese momento.
6. **Observaciones y cierre:** alcance, riesgos, anexos, revisión y decisión.

Los textos fijos (historias de usuario con su *Como / Quiero / Para*, observaciones, logo) se editan en [`reporters/reporte.config.ts`](reporters/reporte.config.ts). La versión de la APP y el release se pasan al ejecutar:

```bash
APP_VERSION=1.2.0 RELEASE="Sprint 5" npm run regresion
```

### Reporte HTML (equipo técnico)
```bash
npx playwright show-report
```

Para analizar un fallo con el Trace Viewer (disponible cuando hubo reintento):

```bash
npx playwright show-trace test-results/[carpeta-del-test]/trace.zip
```

---

## Ejecutar la regresión desde GitHub Actions

No hace falta clonar el repositorio para generar el informe:

1. Ir a la pestaña **Actions** del repositorio → **Regresión Muevelo (informe PDF)**.
2. Clic en **Run workflow**. Opcionalmente, llenar *Versión de la APP* y *Release*.
3. Al terminar la ejecución, abrirla y descargar el PDF desde la sección **Artifacts** (`informe-regresion-<número>`).

| Detalle | Valor |
|---------|-------|
| Disparador | Manual (`workflow_dispatch`). No corre en push ni en PR porque envía formularios reales al ambiente |
| Ejecuciones simultáneas | No: si se lanza una mientras otra está en curso, la segunda espera |
| Artefactos | `informe-regresion-<n>` (PDF) y `playwright-report-<n>` (HTML), conservados **7 días** |
| Permisos | Lanzar: acceso de escritura. Descargar el PDF: acceso de lectura |

### Configuración del repositorio
En **Settings → Secrets and variables → Actions**:

| Tipo | Nombre | Uso |
|------|--------|-----|
| Secret | `BASE_URL` | **Obligatorio.** URL del ambiente de pruebas |
| Secret | `USER_EMAIL`, `USER_PASSWORD` | Reservados para flujos autenticados |
| Variable | `AMBIENTE` | Nombre del ambiente en el informe (p. ej. `UAT`). Necesario si `BASE_URL` no contiene el nombre del ambiente |

> [!WARNING]
> Si el ambiente solo es accesible desde la red corporativa, los runners de GitHub no pueden alcanzarlo y todas las pruebas fallarán por tiempo agotado. Se requiere un *self-hosted runner* dentro de la red o una URL pública (p. ej. zrok) en el secreto `BASE_URL`.

---

## Convenciones

### Buenas prácticas
* Priorizar selectores accesibles: `getByRole`, `getByLabel`, `getByTestId`.
* Evitar esperas fijas (`waitForTimeout`); usar las aserciones con auto-espera de Playwright. Las excepciones están en `tests/helpers/acciones.ts`: `clicEnviar()`, para botones que la página bloquea mientras valida el formulario, y las esperas por el límite de solicitudes (ver abajo).
* **Límite de solicitudes del sitio:** si se envían formularios muy seguidos, la página muestra *"Hiciste demasiadas solicitudes seguidas"*. Para evitarlo hay una pausa tras cada flujo (`PAUSA_ENTRE_FLUJOS_S`, 20 s por defecto, `0` para quitarla). Si el aviso aparece igual, `clicEnviar()` espera (`ESPERA_LIMITE_S`, 65 s por defecto) y reenvía hasta 2 veces; si sigue bloqueado, el informe lo indica como bloqueo del ambiente y no como error del formulario.
* Cada prueba debe ser independiente y no depender del orden de ejecución.
* Leer la configuración desde `tests/helpers/env.ts` y no escribir URLs ni credenciales en el código.
* Separar los pasos reutilizables (`[flujo].ts`) de los casos de prueba (`[flujo].spec.ts`).

### Pasos y evidencias (Gherkin)
Las acciones de cada flujo se agrupan con `paso()`. Su nombre se usa como línea del Gherkin y como pie de la captura en el informe:

```ts
await paso(page, "Dado que el usuario abre el sitio de Muevelo", async () => {
  await page.goto(url);
});

// Sin captura en pasos de transición (por ejemplo, al enviar)
await paso(page, "Cuando envía el formulario de cotización", async () => {
  await clicEnviar(page, page.getByRole("button", { name: "Cotizar mi carro" }));
}, { captura: false });

// El "Entonces" debe comprobar el resultado con una aserción
await paso(page, "Entonces visualiza la confirmación de envío del formulario", async () => {
  await expect(page.getByRole("button", { name: "Volver al inicio" })).toBeVisible();
});
```

* Empezar cada nombre con **Dado** (contexto), **Cuando** (acción), **Entonces** (comprobación) o **Y** (continuación).
* Redactarlos en lenguaje de negocio: "Diligencia sus datos personales", no "Click en textbox".

### Nuevos escenarios en la regresión
Cada test de `basics.spec.ts` declara su ID y su historia de usuario, que aparecen en el informe:

```ts
test('Nombre del escenario', escenario('MUV-007', 'Historia de usuario'), async ({ page }) => { /* ... */ });
```

Si la historia es nueva, agrega su *Como / Quiero / Para* en [`reporters/reporte.config.ts`](reporters/reporte.config.ts).

### Flujo de contribución
1. Crear una rama desde `main`: `feature/[ticket]-descripcion`.
2. Agregar o actualizar las pruebas.
3. Verificar localmente con `npm run regresion` y revisar el informe PDF.
4. Abrir un Pull Request con el enlace al ticket y evidencias si aplica.

---

## Próximos pasos

* Habilitar la ejecución en GitHub Actions contra el ambiente de pruebas (*self-hosted runner* o URL pública).
* Automatizar el inicio de sesión y el módulo administrador cuando se tengan disponibles las cuentas con permisos correspondientes.

---

## Contacto

**Equipo QA – Simon** [Pregunta por el respectivo QA o Dev responsable]
