import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resolverPuerta } from "./contenido";
import { dosCifras } from "./contenido-rutas";
import type { Puerta } from "./tipos";

/**
 * Versión de prueba (/demo) para enseñar el calendario.
 * Solo lee la carpeta content-demo del repo: nunca la nube ni el contenido real,
 * y no toca la fecha ni el PIN de la web de verdad.
 */
export const CARPETA_DEMO = path.join(process.cwd(), "content-demo");
export const BASE_DEMO = "/demo";

export async function leerPuertaDemo(dia: number): Promise<Puerta> {
  let puerta: Puerta | null = null;
  try {
    const ruta = path.join(/*turbopackIgnore: true*/ CARPETA_DEMO, dosCifras(dia), "puerta.json");
    puerta = JSON.parse(await readFile(ruta, "utf8")) as Puerta;
  } catch {}
  return resolverPuerta(dia, puerta, `${BASE_DEMO}/media`);
}
