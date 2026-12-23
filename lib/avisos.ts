import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { leerTextoCacheado, listarNube, olvidarListado, olvidarTexto } from "./listado";
import webpush from "web-push";
import { soloLectura, usaNube } from "./admin";
import { NOMBRE } from "./config";
import { aperturaPuerta, ahora, estadoPuerta } from "./fechas";

/*
 * Avisos al móvil (Web Push). Hacen falta tres variables en Vercel:
 *   VAPID_PUBLICA y VAPID_PRIVADA  →  se generan con `npx web-push generate-vapid-keys`
 *   CRON_SECRET                     →  cualquier cadena larga; Vercel la usa para llamar a /api/avisos
 * Cada móvil suscrito se guarda como un archivo en el almacén privado (avisos/xxxx.json).
 */

export interface Suscripcion {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

const PUBLICA = (process.env.VAPID_PUBLICA || "").trim();
const PRIVADA = (process.env.VAPID_PRIVADA || "").trim();

export const avisosConfigurados = () => !!(PUBLICA && PRIVADA);
export const clavePublicaAvisos = () => (avisosConfigurados() ? PUBLICA : null);

const CARPETA_LOCAL = path.join(process.cwd(), ".avisos");
const idDe = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex").slice(0, 24);

export function suscripcionValida(s: unknown): s is Suscripcion {
  const x = s as Suscripcion;
  if (!x || typeof x.endpoint !== "string" || x.endpoint.length > 1000) return false;
  try {
    if (new URL(x.endpoint).protocol !== "https:") return false;
  } catch {
    return false;
  }
  return typeof x.keys?.p256dh === "string" && typeof x.keys?.auth === "string" && x.keys.p256dh.length < 200 && x.keys.auth.length < 100;
}

export async function guardarSuscripcion(s: Suscripcion): Promise<void> {
  const limpia: Suscripcion = { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
  const texto = JSON.stringify(limpia);
  const nombre = `${idDe(s.endpoint)}.json`;
  if (usaNube()) {
    await put(`avisos/${nombre}`, texto, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
    olvidarListado("avisos/");
    olvidarTexto(`avisos/${nombre}`);
    return;
  }
  if (soloLectura()) return;
  await mkdir(CARPETA_LOCAL, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ CARPETA_LOCAL, nombre), texto);
}

async function listarSuscripciones(): Promise<{ id: string; s: Suscripcion }[]> {
  const res: { id: string; s: Suscripcion }[] = [];
  if (usaNube()) {
    for (const b of await listarNube("avisos/")) {
      try {
        const texto = await leerTextoCacheado(b.pathname);
        if (!texto) continue;
        const s = JSON.parse(texto);
        if (suscripcionValida(s)) res.push({ id: b.pathname, s });
      } catch {}
    }
    return res;
  }
  try {
    for (const n of await readdir(CARPETA_LOCAL)) {
      try {
        const s = JSON.parse(await readFile(path.join(/*turbopackIgnore: true*/ CARPETA_LOCAL, n), "utf8"));
        if (suscripcionValida(s)) res.push({ id: n, s });
      } catch {}
    }
  } catch {}
  return res;
}

async function borrarSuscripcion(id: string) {
  try {
    if (usaNube()) {
      await del(id);
      olvidarListado("avisos/");
    }
    else await unlink(path.join(/*turbopackIgnore: true*/ CARPETA_LOCAL, id));
  } catch {}
}

export async function contarSuscripciones(): Promise<number> {
  return (await listarSuscripciones()).length;
}

export interface Mensaje {
  titulo: string;
  cuerpo: string;
  /** Puertas que ya se pueden abrir: el móvil cuenta cuántas le faltan para el globito del icono. */
  disponibles: number[];
  url?: string;
}

/** Manda el aviso a todos los móviles suscritos. Los que ya no existen se borran. */
export async function enviarATodos(m: Mensaje): Promise<{ enviados: number; fallidos: number }> {
  if (!avisosConfigurados()) return { enviados: 0, fallidos: 0 };
  webpush.setVapidDetails("https://github.com/hehedaniel/calendario-adviento", PUBLICA, PRIVADA);
  let enviados = 0;
  let fallidos = 0;
  for (const { id, s } of await listarSuscripciones()) {
    try {
      await webpush.sendNotification(s, JSON.stringify(m), { TTL: 60 * 60 * 12, urgency: "high" });
      enviados++;
    } catch (e) {
      fallidos++;
      const codigo = (e as { statusCode?: number }).statusCode;
      if (codigo === 404 || codigo === 410) await borrarSuscripcion(id);
    }
  }
  return { enviados, fallidos };
}

export function puertasDisponibles(t = ahora()): number[] {
  return Array.from({ length: 24 }, (_, i) => i + 1).filter((d) => estadoPuerta(d, t) === "abierta");
}

const FRASES = [
  "ya te está esperando",
  "tiene algo dentro para ti",
  "está deseando que la abras",
  "ya se puede abrir",
];

/** El aviso de la mañana: solo si hoy se ha abierto una puerta nueva. */
export function mensajeDeHoy(t = ahora()): Mensaje | null {
  const dia = Array.from({ length: 24 }, (_, i) => i + 1).find((d) => {
    const a = aperturaPuerta(d);
    return t >= a && t - a < 86_400_000;
  });
  if (!dia || estadoPuerta(dia, t) !== "abierta") return null;
  const disponibles = puertasDisponibles(t);
  if (dia === 24)
    return { titulo: "¡Feliz Nochebuena! 🎄", cuerpo: `Buenos días, ${NOMBRE} ❤ La última puerta ya está abierta`, disponibles };
  return {
    titulo: "Tienes una puerta nueva 🎁",
    cuerpo: `Buenos días, ${NOMBRE} ☀️ La puerta ${dia} ${FRASES[dia % FRASES.length]}`,
    disponibles,
  };
}

