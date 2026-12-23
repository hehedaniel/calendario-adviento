import "server-only";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { listarNube, olvidarListado } from "./listado";
import { soloLectura, usaNube } from "./admin";
import { CARPETA_CONTENIDO } from "./contenido-rutas";
import { horaBonita } from "./intentos";
import { telegram } from "./telegram";

/*
 * Vales canjeados: canjes/<puerta>-<bloque>_<instante> en el almacén (o content/_registro/canjes en local).
 * La clave "07-2" es el bloque 2 de la puerta 7.
 */
const LOCAL = path.join(/*turbopackIgnore: true*/ CARPETA_CONTENIDO, "_registro", "canjes");
export const claveVale = (dia: number, i: number) => `${String(dia).padStart(2, "0")}-${i}`;

async function nombres(): Promise<{ nombre: string; url?: string }[]> {
  if (usaNube()) {
    return (await listarNube("canjes/")).map((b) => ({ nombre: b.pathname.slice("canjes/".length), url: b.url }));
  }
  try {
    return (await readdir(LOCAL)).map((nombre) => ({ nombre }));
  } catch {
    return [];
  }
}

/** clave del vale → cuándo lo canjeó. */
export async function listarCanjes(): Promise<Record<string, number>> {
  const res: Record<string, number> = {};
  for (const { nombre } of await nombres()) {
    const m = nombre.match(/^(\d{2}-\d+)_(\d{13})$/);
    if (m) res[m[1]] = Number(m[2]);
  }
  return res;
}

export async function canjear(dia: number, i: number, texto: string, t: number): Promise<number> {
  const clave = claveVale(dia, i);
  const ya = (await listarCanjes())[clave];
  if (ya) return ya;
  const nombre = `${clave}_${t}`;
  if (usaNube()) {
    await put(`canjes/${nombre}`, "1", { access: "private", addRandomSuffix: false, contentType: "text/plain" });
    olvidarListado("canjes/");
  } else if (!soloLectura()) {
    // En solo lectura no se guarda en el servidor: lo recuerda su móvil, y a ti te llega el aviso igual.
    await mkdir(LOCAL, { recursive: true });
    await writeFile(path.join(/*turbopackIgnore: true*/ LOCAL, nombre), "1");
  }
  await telegram(`🎟️ Quiere canjear su vale por ${texto} (puerta ${dia}, ${horaBonita(t)}).`);
  return t;
}

/** Desde el panel: deja el vale como nuevo. */
export async function devolverCanje(clave: string): Promise<void> {
  for (const n of await nombres()) {
    if (!n.nombre.startsWith(`${clave}_`)) continue;
    if (usaNube()) {
      await del(n.url ?? `canjes/${n.nombre}`);
      olvidarListado("canjes/");
    }
    else await unlink(path.join(/*turbopackIgnore: true*/ LOCAL, n.nombre)).catch(() => {});
  }
}

