import "server-only";
import { readdir, readFile, rename, stat, unlink, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { copy, del, put } from "@vercel/blob";
import { leerTextoCacheado, listarNube, olvidarListado, olvidarTexto } from "./listado";
import repoAjustes from "@/ajustes.json";
import { usaNube } from "./admin";
import { CARPETA_CONTENIDO, dosCifras } from "./contenido-rutas";
import { rutaNube } from "./nombres";
import { TIPOS_MEDIO, nombreValido } from "./tipos-medio";
import { TEMAS, type Ajustes, type Puerta } from "./tipos";

/*
 * Dónde vive el contenido:
 *  - "repo": la carpeta content/ y ajustes.json del repositorio (lo que subes con git).
 *  - "nube": un almacén privado de Vercel Blob, para lo que se edita desde el panel online.
 * Si algo existe en la nube, manda sobre lo del repo.
 */

export interface Archivo {
  nombre: string;
  tipo: "imagen" | "audio" | "video";
  bytes: number;
  origen: "repo" | "nube";
}

const carpeta = (dia: number) => path.join(/*turbopackIgnore: true*/ CARPETA_CONTENIDO, dosCifras(dia));
const tipoDe = (nombre: string): Archivo["tipo"] | null => {
  const t = TIPOS_MEDIO[path.extname(nombre).toLowerCase()];
  return !t ? null : t.startsWith("image/") ? "imagen" : t.startsWith("audio/") ? "audio" : "video";
};

async function leerTextoNube(pathname: string): Promise<string | null> {
  if (!usaNube()) return null;
  try {
    return await leerTextoCacheado(pathname);
  } catch {
    return null;
  }
}

async function escribirTextoNube(pathname: string, texto: string) {
  await put(pathname, texto, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
  olvidarTexto(pathname);
}

/* ---------------- Ajustes ---------------- */

function normalizarAjustes(a: Partial<Ajustes> | undefined): Ajustes {
  return {
    tema: a?.tema && TEMAS.includes(a.tema) ? a.tema : "clasico",
    obligarOrden: a?.obligarOrden !== false,
    efectos: { nieve: true, luces: true, destellos: true, ...(a?.efectos ?? {}) },
  };
}

export const leerAjustes = cache(async function leerAjustes(): Promise<Ajustes> {
  const nube = await leerTextoNube("ajustes.json");
  if (nube) {
    try {
      return normalizarAjustes(JSON.parse(nube));
    } catch {}
  }
  return normalizarAjustes(repoAjustes as Partial<Ajustes>);
});

export async function guardarAjustes(a: Ajustes): Promise<void> {
  const texto = JSON.stringify(normalizarAjustes(a), null, 2) + "\n";
  if (usaNube()) await escribirTextoNube("ajustes.json", texto);
  else await writeFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "ajustes.json"), texto);
}

/* ---------------- Puertas ---------------- */

/** Lee el puerta.json sin mirar la fecha. Quien llame tiene que haber comprobado antes si puede. */
export async function leerPuertaSinComprobar(dia: number): Promise<Puerta | null> {
  const nube = await leerTextoNube(rutaNube(dia, "puerta.json"));
  if (nube) {
    try {
      return JSON.parse(nube);
    } catch {}
  }
  try {
    return JSON.parse(await readFile(path.join(/*turbopackIgnore: true*/ carpeta(dia), "puerta.json"), "utf8"));
  } catch {
    return null;
  }
}

export async function guardarPuerta(dia: number, p: Puerta): Promise<void> {
  const texto = JSON.stringify(p, null, 2) + "\n";
  if (usaNube()) return escribirTextoNube(rutaNube(dia, "puerta.json"), texto);
  await mkdir(carpeta(dia), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ carpeta(dia), "puerta.json"), texto);
}

/* ---------------- Puerta secreta ---------------- */

const RUTA_SECRETA_LOCAL = () => path.join(/*turbopackIgnore: true*/ CARPETA_CONTENIDO, "secreta.json");

export interface EstadoSecreta {
  desbloqueada: boolean;
  /** Pista escondida al final de una puerta normal. Solo se ve con la secreta desbloqueada. */
  pista?: { dia: number; texto: string };
}

function normalizarSecreta(x: Partial<EstadoSecreta> | null): EstadoSecreta {
  const dia = Number(x?.pista?.dia);
  const texto = typeof x?.pista?.texto === "string" ? x.pista.texto.trim().slice(0, 300) : "";
  return {
    desbloqueada: x?.desbloqueada === true,
    ...(dia >= 1 && dia <= 24 && Number.isInteger(dia) && texto && { pista: { dia, texto } }),
  };
}

export const leerEstadoSecreta = cache(async function leerEstadoSecreta(): Promise<EstadoSecreta> {
  let texto = await leerTextoNube("secreta.json");
  if (!texto) {
    try {
      texto = await readFile(RUTA_SECRETA_LOCAL(), "utf8");
    } catch {
      return { desbloqueada: false };
    }
  }
  try {
    return normalizarSecreta(JSON.parse(texto));
  } catch {
    return { desbloqueada: false };
  }
});

/** Si la puerta secreta está desbloqueada. Mientras no lo esté, la web hace como si no existiera. */
export const secretaDesbloqueada = async () => (await leerEstadoSecreta()).desbloqueada;

export async function guardarEstadoSecreta(e: EstadoSecreta): Promise<EstadoSecreta> {
  const limpio = normalizarSecreta(e);
  const texto = JSON.stringify(limpio, null, 2) + "\n";
  if (usaNube()) await escribirTextoNube("secreta.json", texto);
  else {
    await mkdir(CARPETA_CONTENIDO, { recursive: true });
    await writeFile(RUTA_SECRETA_LOCAL(), texto);
  }
  return limpio;
}

/* ---------------- Archivos ---------------- */

/**
 * Los medios de una puerta. Sin `fresco`, sale de un único listado cacheado de todas las puertas
 * (así la portada del panel hace un list() en vez de 24). El editor de cada puerta pide `fresco`.
 */
export async function listarArchivos(dia: number, { fresco = false } = {}): Promise<Archivo[]> {
  const res = new Map<string, Archivo>();
  try {
    for (const nombre of (await readdir(carpeta(dia))).sort()) {
      const tipo = tipoDe(nombre);
      if (!tipo || !nombreValido(nombre)) continue;
      const { size } = await stat(path.join(/*turbopackIgnore: true*/ carpeta(dia), nombre));
      res.set(nombre, { nombre, tipo, bytes: size, origen: "repo" });
    }
  } catch {}
  if (usaNube()) {
    try {
      const blobs = fresco
        ? await listarNube(rutaNube(dia), { fresco: true })
        : (await listarNube("puertas/")).filter((b) => b.pathname.startsWith(rutaNube(dia)));
      for (const b of blobs) {
        const nombre = b.pathname.slice(rutaNube(dia).length);
        const tipo = tipoDe(nombre);
        if (!tipo || nombre.includes("/")) continue;
        res.set(nombre, { nombre, tipo, bytes: b.size, origen: "nube" });
      }
    } catch {}
  }
  return [...res.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Solo en local sin nube: guarda un archivo en content/NN/. */
export async function guardarArchivoLocal(dia: number, nombre: string, datos: Buffer): Promise<void> {
  await mkdir(carpeta(dia), { recursive: true });
  const tmp = path.join(/*turbopackIgnore: true*/ carpeta(dia), `.subiendo-${nombre}`);
  await writeFile(tmp, datos);
  await rename(tmp, path.join(/*turbopackIgnore: true*/ carpeta(dia), nombre));
}

export async function existeArchivoLocal(dia: number, nombre: string): Promise<boolean> {
  try {
    await stat(path.join(/*turbopackIgnore: true*/ carpeta(dia), nombre));
    return true;
  } catch {
    return false;
  }
}

export async function borrarArchivo(dia: number, a: Archivo): Promise<void> {
  if (!nombreValido(a.nombre)) return;
  if (a.origen === "nube") {
    await del(rutaNube(dia, a.nombre));
    olvidarListado("puertas/");
  }
  else if (process.env.NODE_ENV === "development") await unlink(path.join(/*turbopackIgnore: true*/ carpeta(dia), a.nombre));
}

/* ---------------- Mover días ---------------- */

/**
 * Intercambia todo lo de dos huecos (puerta.json y sus archivos): lo de A pasa a B y lo de B a A.
 * Si uno está vacío, es simplemente mover. Los bloques nombran sus archivos sin carpeta, así que siguen valiendo.
 */
export async function intercambiarHuecos(a: number, b: number): Promise<void> {
  if (usaNube()) {
    const [enA, enB] = await Promise.all([listarNube(rutaNube(a), { fresco: true }), listarNube(rutaNube(b), { fresco: true })]);
    const tmp = `intercambio/${Date.now()}`;
    const opciones = { access: "private" as const, addRandomSuffix: false, allowOverwrite: true };
    const nombre = (x: { pathname: string }, dia: number) => x.pathname.slice(rutaNube(dia).length);
    // 1) copia de seguridad de los dos lados, 2) se vacían, 3) cada uno a su nuevo sitio, 4) limpieza.
    await Promise.all([
      ...enA.map((x) => copy(x.url, `${tmp}/a/${nombre(x, a)}`, opciones)),
      ...enB.map((x) => copy(x.url, `${tmp}/b/${nombre(x, b)}`, opciones)),
    ]);
    const originales = [...enA, ...enB].map((x) => x.url);
    if (originales.length) await del(originales);
    const copias = await listarNube(`${tmp}/`, { fresco: true });
    await Promise.all(
      copias.map((x) => {
        const resto = x.pathname.slice(tmp.length + 1);
        const destino = resto.startsWith("a/") ? rutaNube(b, resto.slice(2)) : rutaNube(a, resto.slice(2));
        return copy(x.url, destino, opciones);
      }),
    );
    if (copias.length) await del(copias.map((x) => x.url));
    olvidarListado("puertas/");
    olvidarTexto(rutaNube(a, "puerta.json"));
    olvidarTexto(rutaNube(b, "puerta.json"));
    return;
  }
  const ca = carpeta(a);
  const cb = carpeta(b);
  const tmp = `${ca}.intercambio`;
  const existe = async (c: string) => stat(c).then(() => true, () => false);
  if (await existe(ca)) await rename(ca, tmp);
  if (await existe(cb)) await rename(cb, ca);
  if (await existe(tmp)) await rename(tmp, cb);
}
