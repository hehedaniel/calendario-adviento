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
 * Cada intento es un archivo diminuto cuyo nombre lleva todo: intentos/<instante>_<puerta>_<origen>_<azar>
 * Así no hay que leer nada para listarlos y dos intentos a la vez no se pisan.
 * Opcional: aviso por Telegram con TELEGRAM_TOKEN y TELEGRAM_CHAT_ID.
 */

export type Origen = "toque" | "enlace";
export type Quien = "ella" | "tu";
export const DISPOSITIVOS = ["iphone", "ipad", "android", "mac", "windows", "otro"] as const;
export type Dispositivo = (typeof DISPOSITIVOS)[number];
export interface Intento {
  t: number;
  dia: number;
  origen: Origen;
  /** "tu" si el móvil tiene la sesión del panel /config abierta. */
  quien: Quien;
  dispositivo: Dispositivo;
}

/** Qué aparato es, a partir del user-agent. Solo sirve de pista para distinguir móviles. */
export function dispositivoDe(ua: string | null): Dispositivo {
  const u = ua ?? "";
  if (/iPhone|iPod/.test(u)) return "iphone";
  if (/iPad/.test(u)) return "ipad";
  if (/Android/.test(u)) return "android";
  if (/Macintosh/.test(u)) return "mac";
  if (/Windows/.test(u)) return "windows";
  return "otro";
}

const CARPETA_LOCAL = path.join(process.cwd(), ".intentos");
const RAFAGA = 2 * 60_000; // intentos separados menos de esto cuentan como la misma racha
const UMBRALES = [5, 10, 20, 50, 100];

const nombre = (i: Intento) =>
  `${i.t}_${String(i.dia).padStart(2, "0")}_${i.origen}_${i.quien}_${i.dispositivo}_${randomBytes(3).toString("hex")}`;
function leerNombre(n: string): Intento | null {
  const m = n.match(/^(\d{13})_(\d{2})_(toque|enlace)_(?:(ella|tu)_([a-z]+)_)?[0-9a-f]+$/);
  if (!m) return null;
  const d = m[5] as Dispositivo;
  return {
    t: Number(m[1]),
    dia: Number(m[2]),
    origen: m[3] as Origen,
    quien: (m[4] as Quien) ?? "ella",
    dispositivo: DISPOSITIVOS.includes(d) ? d : "otro",
  };
}

async function guardar(i: Intento) {
  if (usaNube()) {
    // El contenido da igual (todo va en el nombre), pero Blob no acepta archivos vacíos.
    await put(`intentos/${nombre(i)}`, "1", { access: "private", addRandomSuffix: false, contentType: "text/plain" });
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

export const NOMBRE_DISPOSITIVO: Record<Dispositivo, string> = {
  iphone: "un iPhone",
  ipad: "un iPad",
  android: "un Android",
  mac: "un Mac",
  windows: "un PC con Windows",
  otro: "otro aparato",
};

const listaPuertas = (dias: number[]) => {
  const u = [...new Set(dias)].sort((a, b) => a - b);
  return u.length === 1 ? `la ${u[0]}` : `${u.slice(0, -1).join(", ")} y ${u[u.length - 1]}`;
};

/**
 * Apunta el intento y, si hay Telegram, avisa: con el primero de cada racha,
 * y luego solo al llegar a 5, 10, 20… seguidos, para no llenar el móvil.
 */
export async function registrarIntento(
  dia: number,
  origen: Origen,
  t: number,
  quien: Quien,
  dispositivo: Dispositivo,
): Promise<void> {
  const nuevo: Intento = { t, dia, origen, quien, dispositivo };
  await guardar(nuevo);
  // Los tuyos se apuntan (marcados) pero no te avisan por Telegram.
  if (!telegramConfigurado() || quien === "tu") return;

  const todos = (await listarIntentos().catch(() => [nuevo])).filter((i) => i.quien === "ella");
  const rafaga: Intento[] = [];
  let anterior = t;
  for (const i of todos) {
    if (i.t > t) continue;
    if (anterior - i.t > RAFAGA) break;
    rafaga.push(i);
    anterior = i.t;
  }
  const n = Math.max(1, rafaga.length);
  const via = (origen === "enlace" ? " (entrando por el enlace directo 🕵️)" : "") + ` desde ${NOMBRE_DISPOSITIVO[dispositivo]}`;
  if (n === 1) {
    await telegram(`🔒 Ha intentado abrir la puerta ${dia}${via}. Faltan ${textoFalta(aperturaPuerta(dia) - t)}.`);
  } else if (UMBRALES.includes(n)) {
    const minutos = Math.max(1, Math.round((t - rafaga[rafaga.length - 1].t) / 60_000));
    await telegram(`🚨 Sigue insistiendo: ${n} intentos en ${minutos} min (puertas ${listaPuertas(rafaga.map((i) => i.dia))}).`);
  }
}
