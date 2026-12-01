import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, list, put } from "@vercel/blob";
import { usaNube } from "./admin";
import { ZONA } from "./config";
import { aperturaPuerta } from "./fechas";

/*
 * Registro de cada vez que intenta abrir una puerta que aún no toca.
 * Cada intento es un archivo vacío cuyo nombre lleva todo: intentos/<instante>_<puerta>_<origen>_<azar>
 * Así no hay que leer nada para listarlos y dos intentos a la vez no se pisan.
 * Opcional: aviso por Telegram con TELEGRAM_TOKEN y TELEGRAM_CHAT_ID.
 */

export type Origen = "toque" | "enlace";
export interface Intento {
  t: number;
  dia: number;
  origen: Origen;
}

const CARPETA_LOCAL = path.join(process.cwd(), ".intentos");
const RAFAGA = 2 * 60_000; // intentos separados menos de esto cuentan como la misma racha
const UMBRALES = [5, 10, 20, 50, 100];

const nombre = (i: Intento) => `${i.t}_${String(i.dia).padStart(2, "0")}_${i.origen}_${randomBytes(3).toString("hex")}`;
function leerNombre(n: string): Intento | null {
  const m = n.match(/^(\d{13})_(\d{2})_(toque|enlace)_[0-9a-f]+$/);
  return m ? { t: Number(m[1]), dia: Number(m[2]), origen: m[3] as Origen } : null;
}

async function guardar(i: Intento) {
  if (usaNube()) {
    await put(`intentos/${nombre(i)}`, "", { access: "private", addRandomSuffix: false, contentType: "text/plain" });
    return;
  }
  await mkdir(CARPETA_LOCAL, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ CARPETA_LOCAL, nombre(i)), "");
}

/** Todos los intentos, del más nuevo al más antiguo. */
export async function listarIntentos(): Promise<Intento[]> {
  const res: Intento[] = [];
  if (usaNube()) {
    let cursor: string | undefined;
    do {
      const r = await list({ prefix: "intentos/", cursor, limit: 1000 });
      for (const b of r.blobs) {
        const i = leerNombre(b.pathname.slice("intentos/".length));
        if (i) res.push(i);
      }
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
  } else {
    try {
      for (const n of await readdir(CARPETA_LOCAL)) {
        const i = leerNombre(n);
        if (i) res.push(i);
      }
    } catch {}
  }
  return res.sort((a, b) => b.t - a.t);
}

export async function borrarIntentos(): Promise<void> {
  if (usaNube()) {
    let cursor: string | undefined;
    do {
      const r = await list({ prefix: "intentos/", cursor, limit: 1000 });
      if (r.blobs.length) await del(r.blobs.map((b) => b.url));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return;
  }
  const { rm } = await import("node:fs/promises");
  await rm(CARPETA_LOCAL, { recursive: true, force: true });
}

/* ---------------- Telegram ---------------- */

const TOKEN = (process.env.TELEGRAM_TOKEN || "").trim();
const CHAT = (process.env.TELEGRAM_CHAT_ID || "").trim();
export const telegramConfigurado = () => !!(TOKEN && CHAT);

async function telegram(texto: string) {
  if (!telegramConfigurado()) return;
  try {
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT, text: texto, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {}
}

export function textoFalta(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 36) return `${h} h`;
  const d = Math.round(h / 24);
  return `${d} día${d === 1 ? "" : "s"}`;
}

export const horaBonita = (t: number) =>
  new Intl.DateTimeFormat("es-ES", { timeZone: ZONA, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(t));

const listaPuertas = (dias: number[]) => {
  const u = [...new Set(dias)].sort((a, b) => a - b);
  return u.length === 1 ? `la ${u[0]}` : `${u.slice(0, -1).join(", ")} y ${u[u.length - 1]}`;
};

/**
 * Apunta el intento y, si hay Telegram, avisa: con el primero de cada racha,
 * y luego solo al llegar a 5, 10, 20… seguidos, para no llenar el móvil.
 */
export async function registrarIntento(dia: number, origen: Origen, t = Date.now()): Promise<void> {
  const nuevo: Intento = { t, dia, origen };
  await guardar(nuevo);
  if (!telegramConfigurado()) return;

  const todos = await listarIntentos().catch(() => [nuevo]);
  const rafaga: Intento[] = [];
  let anterior = t;
  for (const i of todos) {
    if (i.t > t) continue;
    if (anterior - i.t > RAFAGA) break;
    rafaga.push(i);
    anterior = i.t;
  }
  const n = Math.max(1, rafaga.length);
  const via = origen === "enlace" ? " (entrando por el enlace directo 🕵️)" : "";
  if (n === 1) {
    await telegram(`🔒 Ha intentado abrir la puerta ${dia}${via}. Faltan ${textoFalta(aperturaPuerta(dia) - t)}.`);
  } else if (UMBRALES.includes(n)) {
    const minutos = Math.max(1, Math.round((t - rafaga[rafaga.length - 1].t) / 60_000));
    await telegram(`🚨 Sigue insistiendo: ${n} intentos en ${minutos} min (puertas ${listaPuertas(rafaga.map((i) => i.dia))}).`);
  }
}
