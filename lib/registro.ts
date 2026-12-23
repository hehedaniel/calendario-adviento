import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { leerTextoCacheado, listarNube, olvidarListado } from "./listado";
import { soloLectura, usaNube } from "./admin";
import { CARPETA_CONTENIDO } from "./contenido-rutas";
import { DISPOSITIVOS, NOMBRE_DISPOSITIVO, horaBonita, type Dispositivo, type Quien } from "./intentos";
import { telegram } from "./telegram";

/*
 * Lo que ella hace y te interesa saber (solo lo ves tú, en /config y por Telegram):
 *  - aperturas/<instante>_<puerta>_<quien>_<aparato>_<azar>     cuándo abre cada puerta por primera vez
 *  - respuestas/<instante>_<puerta>_<quien>_<azar>.json         reacción y notita que te deja al final de una puerta
 *  - contestaciones/<id de su notita>~<instante>.json          lo que tú le contestas a esa notita (lo ve ella en la puerta)
 * La puerta secreta se apunta como puerta 25.
 */

// En local (y en la copia para siempre) va dentro de content/, para que el repo lo lleve consigo.
const LOCAL = (carpeta: string) => path.join(/*turbopackIgnore: true*/ CARPETA_CONTENIDO, "_registro", carpeta);
const azar = () => randomBytes(3).toString("hex");
const dd = (n: number) => String(n).padStart(2, "0");
const nombrePuerta = (dia: number) => (dia === 25 ? "la puerta secreta ✦" : `la puerta ${dia}`);

async function guardar(carpeta: string, nombre: string, contenido: string) {
  if (usaNube()) {
    await put(`${carpeta}/${nombre}`, contenido, { access: "private", addRandomSuffix: false, contentType: "text/plain" });
    olvidarListado(`${carpeta}/`);
    return;
  }
  if (soloLectura()) return;
  await mkdir(LOCAL(carpeta), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ LOCAL(carpeta), nombre), contenido);
}

async function listar(carpeta: string): Promise<string[]> {
  const res: string[] = [];
  if (usaNube()) {
    return (await listarNube(`${carpeta}/`)).map((b) => b.pathname.slice(carpeta.length + 1));
  }
  try {
    res.push(...(await readdir(LOCAL(carpeta))));
  } catch {}
  return res;
}

async function borrar(carpeta: string, nombre: string) {
  if (usaNube()) {
    await del(`${carpeta}/${nombre}`);
    olvidarListado(`${carpeta}/`);
  }
  else if (!soloLectura()) await unlink(path.join(/*turbopackIgnore: true*/ LOCAL(carpeta), nombre)).catch(() => {});
}

async function leer(carpeta: string, nombre: string): Promise<string | null> {
  try {
    // Estos archivos no cambian nunca (cada uno tiene nombre único): se leen una vez y quedan en caché.
    if (usaNube()) return await leerTextoCacheado(`${carpeta}/${nombre}`);
    return await readFile(path.join(/*turbopackIgnore: true*/ LOCAL(carpeta), nombre), "utf8");
  } catch {
    return null;
  }
}

/* ---------------- Aperturas ---------------- */

export interface Apertura {
  t: number;
  dia: number;
  quien: Quien;
  dispositivo: Dispositivo;
}

export async function registrarApertura(a: Apertura): Promise<void> {
  await guardar("aperturas", `${a.t}_${dd(a.dia)}_${a.quien}_${a.dispositivo}_${azar()}`, "1");
  if (a.quien === "tu") return;
  await telegram(`🎁 Ha abierto ${nombrePuerta(a.dia)} (${horaBonita(a.t)}, desde ${NOMBRE_DISPOSITIVO[a.dispositivo]}).`);
}

export async function listarAperturas(): Promise<Apertura[]> {
  const res: Apertura[] = [];
  for (const n of await listar("aperturas")) {
    const m = n.match(/^(\d{13})_(\d{2})_(ella|tu)_([a-z]+)_[0-9a-f]+$/);
    if (!m) continue;
    const d = m[4] as Dispositivo;
    res.push({ t: Number(m[1]), dia: Number(m[2]), quien: m[3] as Quien, dispositivo: DISPOSITIVOS.includes(d) ? d : "otro" });
  }
  return res.sort((a, b) => a.t - b.t);
}

/* ---------------- Respuestas ---------------- */

export const REACCIONES = ["❤️", "😂", "🥹", "😍", "😭", "🔥"] as const;

export interface Respuesta {
  /** Nombre del archivo sin .json: sirve para contestarla. */
  id: string;
  t: number;
  dia: number;
  quien: Quien;
  reaccion?: string;
  nota?: string;
}

export async function registrarRespuesta(r: Omit<Respuesta, "id">): Promise<void> {
  const contenido = JSON.stringify({ reaccion: r.reaccion, nota: r.nota });
  await guardar("respuestas", `${r.t}_${dd(r.dia)}_${r.quien}_${azar()}.json`, contenido);
  if (r.quien === "tu") return;
  const partes = [r.reaccion, r.nota && `«${r.nota}»`].filter(Boolean).join(" ");
  await telegram(`💌 Te ha respondido en ${nombrePuerta(r.dia)}: ${partes}`);
}

export async function listarRespuestas(dia?: number): Promise<Respuesta[]> {
  const res: Respuesta[] = [];
  for (const n of await listar("respuestas")) {
    const m = n.match(/^(\d{13})_(\d{2})_(ella|tu)_[0-9a-f]+\.json$/);
    if (!m || (dia !== undefined && Number(m[2]) !== dia)) continue;
    let datos: { reaccion?: string; nota?: string } = {};
    try {
      datos = JSON.parse((await leer("respuestas", n)) ?? "{}");
    } catch {}
    res.push({ id: n.slice(0, -5), t: Number(m[1]), dia: Number(m[2]), quien: m[3] as Quien, reaccion: datos.reaccion, nota: datos.nota });
  }
  return res.sort((a, b) => b.t - a.t);
}

/* ---------------- Contestaciones (lo que tú le respondes) ---------------- */

export const ID_RESPUESTA = /^\d{13}_\d{2}_(ella|tu)_[0-9a-f]+$/;

export interface Contestacion {
  /** Nombre del archivo: cambia cada vez que editas la contestación, para que le vuelva a salir como nueva. */
  clave: string;
  /** La notita suya a la que contesta. */
  id: string;
  dia: number;
  t: number;
}

function contestacionDe(nombre: string): Contestacion | null {
  const m = nombre.match(/^((\d{13})_(\d{2})_(?:ella|tu)_[0-9a-f]+)~(\d{13})\.json$/);
  return m ? { clave: nombre.slice(0, -5), id: m[1], dia: Number(m[3]), t: Number(m[4]) } : null;
}

/** Solo los nombres (sin leer el texto): basta para saber qué puertas tienen contestación nueva. */
export async function listarContestaciones(): Promise<Contestacion[]> {
  return (await listar("contestaciones")).map(contestacionDe).filter((c): c is Contestacion => !!c);
}

/** Las contestaciones con su texto, indexadas por la notita a la que responden. */
export async function leerContestaciones(dia?: number): Promise<Map<string, Contestacion & { texto: string }>> {
  const res = new Map<string, Contestacion & { texto: string }>();
  const todas = (await listarContestaciones()).filter((c) => dia === undefined || c.dia === dia);
  await Promise.all(
    todas.map(async (c) => {
      let texto = "";
      try {
        texto = String(JSON.parse((await leer("contestaciones", `${c.clave}.json`)) ?? "{}").texto ?? "");
      } catch {}
      const ya = res.get(c.id);
      if (texto && (!ya || ya.t < c.t)) res.set(c.id, { ...c, texto });
    }),
  );
  return res;
}

/** Guarda (o cambia) tu contestación a una notita. Con texto vacío, la borra. */
export async function contestar(id: string, texto: string, t: number): Promise<void> {
  const antiguas = (await listarContestaciones()).filter((c) => c.id === id);
  if (texto) await guardar("contestaciones", `${id}~${t}.json`, JSON.stringify({ texto }));
  await Promise.all(antiguas.map((c) => borrar("contestaciones", `${c.clave}.json`)));
}

/* ---------------- Visitas ---------------- */
// dia 0 = ha entrado al calendario; 1-25 = ha vuelto a mirar una puerta que ya había abierto.

export interface Visita {
  t: number;
  dia: number;
  quien: Quien;
  dispositivo: Dispositivo;
}

export async function registrarVisita(v: Visita): Promise<void> {
  await guardar("visitas", `${v.t}_${dd(v.dia)}_${v.quien}_${v.dispositivo}_${azar()}`, "1");
  if (v.quien === "tu") return;
  const desde = `${horaBonita(v.t)}, desde ${NOMBRE_DISPOSITIVO[v.dispositivo]}`;
  await telegram(v.dia === 0 ? `👋 Ha entrado al calendario (${desde}).` : `👀 Ha vuelto a mirar ${nombrePuerta(v.dia)} (${desde}).`);
}

export async function listarVisitas(): Promise<Visita[]> {
  const res: Visita[] = [];
  for (const n of await listar("visitas")) {
    const m = n.match(/^(\d{13})_(\d{2})_(ella|tu)_([a-z]+)_[0-9a-f]+$/);
    if (!m) continue;
    const d = m[4] as Dispositivo;
    res.push({ t: Number(m[1]), dia: Number(m[2]), quien: m[3] as Quien, dispositivo: DISPOSITIVOS.includes(d) ? d : "otro" });
  }
  return res.sort((a, b) => b.t - a.t);
}

/* ---------------- Lo que ve ella en la puerta ---------------- */

export interface MensajeHilo {
  /** Clave de la contestación: cambia si la editas, para que vuelva a salirle como nueva. */
  clave: string;
  reaccion?: string;
  nota?: string;
  texto: string;
  t: number;
}

/** Sus notitas de una puerta que ya tienen contestación tuya, de la más antigua a la más nueva. */
export async function hiloDePuerta(dia: number, quien: Quien): Promise<MensajeHilo[]> {
  const contestaciones = await leerContestaciones(dia);
  if (!contestaciones.size) return [];
  const suyas = (await listarRespuestas(dia)).filter((r) => r.quien === quien);
  return suyas
    .flatMap((r) => {
      const c = contestaciones.get(r.id);
      return c ? [{ clave: c.clave, reaccion: r.reaccion, nota: r.nota, texto: c.texto, t: c.t }] : [];
    })
    .sort((a, b) => a.t - b.t);
}

/** Puertas con contestación (solo nombres de archivo, sin leer nada): para el aviso del calendario. */
export async function contestacionesPara(quien: Quien): Promise<{ dia: number; clave: string }[]> {
  return (await listarContestaciones()).filter((c) => c.id.includes(`_${quien}_`)).map(({ dia, clave }) => ({ dia, clave }));
}
