import dotenv from "dotenv";
import path from "path";

/**
 * Punto único de configuración de los tests.
 * Los valores se definen en el archivo .env de la raíz del proyecto;
 * para cambiar de servidor o de usuario solo hay que editar ese archivo.
 */
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} en el archivo .env`);
  return value;
}

// URL del servidor contra el que corren las pruebas
export const BASE_URL = required("BASE_URL").replace(/\/+$/, "");

// Usuario administrador
export const ADMIN_EMAIL = process.env.USER_EMAIL ?? "";
export const ADMIN_PASSWORD = process.env.USER_PASSWORD ?? "";

// Usuario cliente
export const CLIENT_EMAIL = process.env.CLIENT_EMAIL ?? "";
export const CLIENT_PASSWORD = process.env.CLIENT_PASSWORD ?? "";
