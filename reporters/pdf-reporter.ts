import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from "@playwright/test/reporter";
import { chromium } from "@playwright/test";
import { execSync } from "child_process";
import dotenv from "dotenv";
import fs from "fs";
import os from "os";
import path from "path";
import { reporteConfig as cfg } from "./reporte.config";

dotenv.config({ path: path.resolve(__dirname, "../.env"), quiet: true });

/**
 * Reporter que genera el informe PDF de ejecución para negocio.
 * Por cada prueba toma: ID / historia (anotaciones), etiquetas (tags),
 * los pasos creados con el helper `paso` (Gherkin) y sus capturas (evidencias).
 */

interface Paso {
  nombre: string;
  fallo: boolean;
  imagen?: string; // data URI
}

interface Escenario {
  id: string;
  titulo: string;
  historia: string;
  etiquetas: string[];
  archivo: string;
  linea: number;
  estado: TestResult["status"];
  duracionMs: number;
  reintentos: number;
  pasos: Paso[];
  error?: string;
  capturaFallo?: string;
}

const RESULTADO: Record<string, { texto: string; clase: string }> = {
  passed: { texto: "Exitoso", clase: "ok" },
  failed: { texto: "Fallido", clase: "error" },
  timedOut: { texto: "Fallido", clase: "error" },
  interrupted: { texto: "Interrumpido", clase: "error" },
  skipped: { texto: "Omitido", clase: "omitido" },
};

class PdfReporter implements Reporter {
  private escenarios = new Map<string, Escenario>();
  private inicio = new Date();
  private config!: FullConfig;

  onBegin(config: FullConfig, _suite: Suite) {
    this.config = config;
    this.inicio = new Date();
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const imagenes = new Map<string, string>();
    let capturaFallo: string | undefined;
    for (const a of result.attachments) {
      if (!a.contentType.startsWith("image/")) continue;
      const datos = a.body ?? (a.path && fs.existsSync(a.path) ? fs.readFileSync(a.path) : undefined);
      if (!datos) continue;
      const uri = `data:${a.contentType};base64,${datos.toString("base64")}`;
      if (a.name === "screenshot") capturaFallo = uri; // captura automática de Playwright al fallar
      else imagenes.set(a.name, uri);
    }

    const pasos: Paso[] = result.steps
      .filter((s) => s.category === "test.step")
      .map((s) => ({ nombre: s.title, fallo: !!s.error, imagen: imagenes.get(s.title) }));

    const anotacion = (tipo: string) => test.annotations.find((a) => a.type === tipo)?.description;

    // Con reintentos, el último resultado reemplaza a los anteriores
    this.escenarios.set(test.id, {
      id: anotacion("id") ?? "",
      titulo: test.title,
      historia: anotacion("historia") ?? "N/A",
      etiquetas: test.tags,
      archivo: path.relative(process.cwd(), test.location.file),
      linea: test.location.line,
      estado: result.status,
      duracionMs: result.duration,
      reintentos: result.retry,
      pasos,
      error: result.error ? errorLegible(result.error.message ?? "") : undefined,
      capturaFallo,
    });
  }

  async onEnd(result: FullResult) {
    if (this.escenarios.size === 0) return;

    const escenarios = [...this.escenarios.values()].sort((a, b) =>
      a.archivo === b.archivo ? a.linea - b.linea : a.archivo.localeCompare(b.archivo),
    );
    escenarios.forEach((e, i) => (e.id ||= `TC-${String(i + 1).padStart(3, "0")}`));

    const carpeta = path.resolve(process.cwd(), "pdf-report");
    fs.mkdirSync(carpeta, { recursive: true });
    const archivo = path.join(carpeta, `informe-ejecucion_${marcaDeTiempo(this.inicio)}.pdf`);

    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(this.html(escenarios, result), { waitUntil: "load" });
      await page.pdf({
        path: archivo,
        format: "A4",
        printBackground: true,
        margin: { top: "16mm", bottom: "18mm", left: "14mm", right: "14mm" },
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: `<div style="width:100%;margin:0 14mm;border-top:1px solid #2fd9c9;padding-top:4px;
            font-size:8px;color:#6b7a8c;text-align:center;font-family:Segoe UI,Arial,sans-serif">
          ${esc(cfg.proyecto)} — ${esc(cfg.titulo)} — página <span class="pageNumber"></span> de <span class="totalPages"></span>
        </div>`,
      });
    } finally {
      await browser.close();
    }
    console.log(`\n📄 Informe PDF generado: ${archivo}\n`);
  }

  // ---------- Construcción del HTML ----------

  private html(escenarios: Escenario[], result: FullResult): string {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${ESTILOS}</style></head><body>
      ${this.portada()}
      ${this.seccionEncabezado(result)}
      ${this.seccionIndicadores(escenarios)}
      ${this.seccionTabla(escenarios)}
      ${this.seccionGherkin(escenarios)}
      ${this.seccionEvidencias(escenarios)}
      ${this.seccionCierre(escenarios)}
      <p class="nota pie">Documento generado automáticamente.</p>
    </body></html>`;
  }

  private portada(): string {
    const ruta = path.resolve(process.cwd(), cfg.logo);
    const logo = fs.existsSync(ruta)
      ? `<img class="logo" src="data:image/png;base64,${fs.readFileSync(ruta).toString("base64")}">`
      : "";
    return `<header class="portada">${logo}
      <div><h1>${esc(cfg.titulo)}</h1><p class="subtitulo">${esc(cfg.proyecto)}</p></div>
    </header>`;
  }

  private seccionEncabezado(result: FullResult): string {
    const filas: [string, string][] = [
      ["Ambiente", ambiente()],
      ["Versión de la APP", cfg.versionApp],
      ["Dispositivo", this.dispositivo()],
      ["Fecha y hora", new Intl.DateTimeFormat("es-CO", { dateStyle: "full", timeStyle: "medium" }).format(this.inicio)],
      ["Duración total", duracion(result.duration)],
      ["Ejecución", ejecucion()],
      ["Commit", commit()],
      ["Framework", `Playwright ${this.config.version} + TypeScript`],
      ["Release / Historias de usuario", cfg.release],
      ["Ejecutado por", ejecutadoPor()],
    ];
    return `<h2>1. Encabezado</h2>${tablaClaveValor(filas)}`;
  }

  private seccionIndicadores(escenarios: Escenario[]): string {
    const omitidos = escenarios.filter((e) => e.estado === "skipped").length;
    const ejecutados = escenarios.length - omitidos;
    const exitosos = escenarios.filter((e) => e.estado === "passed").length;
    const fallidos = ejecutados - exitosos;
    const tasa = ejecutados ? Math.round((exitosos / ejecutados) * 100) : 0;
    const kpi = (titulo: string, valor: string, clase = "") =>
      `<div class="kpi ${clase}"><span>${titulo}</span><b>${valor}</b></div>`;
    return `<h2>2. Resumen de indicadores</h2>
      <div class="kpis">
        ${kpi("EJECUTADOS", String(ejecutados))}
        ${kpi("EXITOSOS", String(exitosos), "ok")}
        ${kpi("FALLIDOS", String(fallidos), fallidos ? "error" : "")}
        ${kpi("TASA DE ÉXITO", `${tasa}%`)}
      </div>
      <p class="nota">Omitidos: ${omitidos}. La tasa de éxito = exitosos / ejecutados (no incluye omitidos).${
        escenarios.some((e) => e.estado === "passed" && e.reintentos > 0)
          ? " «Exitoso (en reintento)»: falló en el primer intento y pasó al repetirse; indica un posible fallo intermitente."
          : ""
      }</p>`;
  }

  private seccionTabla(escenarios: Escenario[]): string {
    const filas = escenarios
      .map((e) => {
        const r = RESULTADO[e.estado];
        const texto = e.estado === "passed" && e.reintentos > 0 ? "Exitoso (en reintento)" : r.texto;
        return `<tr><td class="nowrap">${esc(e.id)}</td><td>${esc(e.titulo)}</td><td>${esc(e.historia)}</td>
          <td>${esc(etiquetas(e.etiquetas))}</td><td class="nowrap">${duracion(e.duracionMs)}</td>
          <td class="resultado ${r.clase}">${texto}</td></tr>`;
      })
      .join("");
    return `<h2>3. Tabla de escenarios</h2>
      <table class="grid"><thead><tr><th>ID</th><th>Escenario</th><th>Historia de usuario</th>
        <th>Etiqueta</th><th>Duración</th><th>Resultado</th></tr></thead><tbody>${filas}</tbody></table>`;
  }

  /** Gherkin generado a partir de los nombres de los pasos, agrupado por historia de usuario. */
  private seccionGherkin(escenarios: Escenario[]): string {
    const porHistoria = new Map<string, Escenario[]>();
    for (const e of escenarios) porHistoria.set(e.historia, [...(porHistoria.get(e.historia) ?? []), e]);

    const bloques = [...porHistoria.entries()].map(([historia, lista]) => {
      const h = cfg.historias[historia];
      const cabecera = [
        `Feature: ${historia === "N/A" ? "Escenarios sin historia de usuario" : historia}`,
        ...(h ? ["", `  Como ${h.como}`, `  Quiero ${h.quiero}`, `  Para ${h.para}`] : []),
      ];
      const cuerpo = lista.flatMap((e) => [
        "",
        ...(e.etiquetas.length ? [`  ${e.etiquetas.join(" ")}`] : []),
        `  Escenario: ${e.titulo}`,
        ...(e.pasos.length
          ? e.pasos.map((p) => `    ${p.nombre}`)
          : ["    # Sin pasos registrados: envuelve las acciones del flujo en paso(...)"]),
      ]);
      return [...cabecera, ...cuerpo].join("\n");
    });

    return `<h2>4. Escenarios Gherkin</h2>
      <p class="nota">Dado = contexto inicial. Cuando = acción del usuario. Entonces = comprobación del resultado con captura de evidencia.</p>
      <pre class="gherkin">${esc(bloques.join("\n\n"))}</pre>`;
  }

  private seccionEvidencias(escenarios: Escenario[]): string {
    const bloques = escenarios
      .map((e) => {
        const titulo = `<h3>${esc(e.id)} — ${esc(e.titulo)}</h3>`;
        const pasoFallido = e.pasos.find((p) => p.fallo);

        const fallo =
          RESULTADO[e.estado].clase === "error"
            ? `<div class="fallo"><b>Resultado: Fallido.</b> ${esc(e.error ?? "Error no especificado")}
                ${pasoFallido ? `<br>Paso donde se detuvo: <b>${esc(pasoFallido.nombre)}</b>.` : ""}</div>`
            : "";

        // Cada paso con captura; el paso que falló usa la captura automática del fallo
        const figuras = e.pasos
          .map((p) => ({ ...p, imagen: p.imagen ?? (p.fallo ? e.capturaFallo : undefined) }))
          .filter((p) => p.imagen)
          .map(
            (p) => `<figure class="${p.fallo ? "error" : ""}"><img src="${p.imagen}">
              <figcaption>${p.fallo ? "✖ " : ""}${esc(p.nombre)}</figcaption></figure>`,
          );
        if (!pasoFallido && e.capturaFallo) {
          figuras.push(`<figure class="error"><img src="${e.capturaFallo}"><figcaption>Pantalla en el momento del fallo</figcaption></figure>`);
        }

        const contenido = figuras.length
          ? `<div class="evidencias">${figuras.join("")}</div>`
          : `<p class="nota">${e.estado === "skipped" ? "Escenario omitido: no se ejecutó." : "Sin capturas: este flujo aún no registra pasos con evidencia."}</p>`;

        return `<section class="escenario">${titulo}${fallo}${contenido}</section>`;
      })
      .join("");

    return `<h2 class="salto">5. Evidencias de ejecución</h2>
      <p class="nota">Capturas de cada paso del escenario (Dado, Cuando, Entonces).</p>${bloques}`;
  }

  private seccionCierre(escenarios: Escenario[]): string {
    const o = cfg.observaciones;
    const omitidos = escenarios.filter((e) => e.estado === "skipped").map((e) => e.id);
    const fueraDeAlcance = omitidos.length
      ? `${o.fueraDeAlcance} Omitidos en esta ejecución: ${omitidos.join(", ")}.`
      : o.fueraDeAlcance;
    return `<h2>6. Observaciones y cierre</h2>${tablaClaveValor([
      ["Escenarios fuera de alcance", fueraDeAlcance],
      ["Riesgos", o.riesgos],
      ["Anexos", o.anexos],
      ["Ejecutado por", ejecutadoPor()],
      ["Revisado por", o.revisadoPor],
      ["Decisión", o.decision],
    ])}`;
  }

  private dispositivo(): string {
    const nombres: Record<string, string> = {
      chromium: "Desktop Chrome (Playwright Chromium)",
      firefox: "Desktop Firefox (Playwright Firefox)",
      webkit: "Desktop Safari (Playwright WebKit)",
    };
    return this.config.projects.map((p) => nombres[p.name] ?? p.name).join(", ");
  }
}

// ---------- Utilidades ----------

function tablaClaveValor(filas: [string, string][]): string {
  return `<table class="kv">${filas.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`;
}

/** En GitHub Actions: quién lanzó la ejecución; en local: el usuario del equipo. */
function ejecutadoPor(): string {
  return process.env.GITHUB_ACTOR ?? os.userInfo().username;
}

function ejecucion(): string {
  if (process.env.GITHUB_ACTIONS) {
    const url = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;
    return `GitHub Actions — ejecución #${process.env.GITHUB_RUN_NUMBER} (${url})`;
  }
  return process.env.CI ? "Integración continua (CI)" : "Ejecución local";
}

function ambiente(): string {
  if (process.env.AMBIENTE) return process.env.AMBIENTE;
  const url = process.env.BASE_URL ?? "";
  const m = url.match(/\b(uat|qa|dev|staging|stg|pruebas)\b/i);
  return m ? m[1].toUpperCase() : url || "N/D";
}

function commit(): string {
  try {
    return execSync('git log -1 --format="%h — %s"', { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || "N/D";
  } catch {
    return "N/D";
  }
}

function etiquetas(tags: string[]): string {
  if (!tags.length) return "N/A";
  return tags.map((t) => t.replace(/^@/, "")).map((t) => t[0].toUpperCase() + t.slice(1)).join(", ");
}

function duracion(ms: number): string {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
}

function esc(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function marcaDeTiempo(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}`;
}

/** Convierte el error técnico de Playwright en un mensaje corto y legible. */
function errorLegible(mensaje: string): string {
  const limpio = mensaje.replace(/\u001b\[[0-9;]*m/g, "");
  if (/Timeout|timed out|exceeded/i.test(limpio)) {
    const elemento = limpio.match(/(getBy\w+\([^)]*\)[^\n]*)/)?.[1];
    return elemento
      ? `La página no respondió a tiempo: no se encontró o no se pudo usar el elemento ${elemento}.`
      : "La página no respondió dentro del tiempo esperado.";
  }
  return limpio.split("\n")[0];
}

const ESTILOS = `
  :root { --turquesa: #2fd9c9; --turquesa-claro: #e8fbf9; --azul: #13233f; --gris: #6b7a8c; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #1f2a37; font-size: 11px; margin: 0; }
  .portada { display: flex; align-items: center; gap: 28px; padding-bottom: 14px; border-bottom: 3px solid var(--turquesa); margin-bottom: 18px; }
  .logo { height: 50px; }
  h1 { font-size: 22px; color: var(--azul); margin: 0 0 8px; line-height: 1.2; }
  .subtitulo { font-size: 13px; font-weight: 600; color: var(--gris); margin: 0; }
  h2 { font-size: 15px; color: var(--azul); border-bottom: 2px solid var(--turquesa); padding-bottom: 4px; margin: 22px 0 10px; break-after: avoid; }
  h3 { font-size: 12px; color: var(--azul); border-bottom: 1px solid var(--turquesa); padding-bottom: 3px; margin: 16px 0 8px; break-after: avoid; }
  .salto { break-before: page; }
  table { width: 100%; border-collapse: collapse; }
  .kv th, .kv td, .grid th, .grid td { border: 1px solid var(--turquesa); padding: 7px 9px; text-align: left; vertical-align: top; }
  .kv th { width: 34%; background: var(--turquesa-claro); color: var(--azul); }
  .grid thead th { background: var(--turquesa-claro); color: var(--azul); }
  .grid tr { break-inside: avoid; }
  .nowrap { white-space: nowrap; }
  .resultado { font-weight: 700; }
  .resultado.ok { color: #2f855a; } .resultado.error { color: #c53030; } .resultado.omitido { color: var(--gris); }
  .kpis { display: flex; gap: 10px; }
  .kpi { flex: 1; border: 1px solid var(--turquesa); border-radius: 6px; padding: 10px 12px; }
  .kpi span { display: block; font-size: 9px; color: var(--gris); letter-spacing: .5px; }
  .kpi b { font-size: 22px; color: var(--azul); }
  .kpi.ok b { color: #2f855a; } .kpi.error b { color: #c53030; }
  .nota { color: var(--gris); }
  .gherkin { font-family: Consolas, "Courier New", monospace; font-size: 9.5px; line-height: 1.45; border: 1px solid var(--turquesa); border-left: 4px solid var(--turquesa); padding: 12px; white-space: pre-wrap; }
  .evidencias { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  figure { margin: 0; border: 1px solid var(--turquesa); break-inside: avoid; }
  figure img { display: block; width: 100%; }
  figcaption { padding: 6px 8px; background: #f5f8fa; border-top: 1px solid var(--turquesa); color: #3d4a5c; }
  figure.error { border-color: #c53030; } figure.error figcaption { color: #c53030; font-weight: 600; }
  .fallo { background: #fff5f5; border-left: 4px solid #c53030; padding: 8px 12px; margin-bottom: 8px; }
  .pie { border-top: 2px solid var(--turquesa); padding-top: 6px; margin-top: 18px; font-size: 9px; }
`;

export default PdfReporter;
