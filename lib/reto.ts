import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SECRETO } from "./config";
import { dosCifras } from "./contenido-rutas";
import type { Reto, RetoPublico } from "./tipos";

/** Fallos antes de que aparezca el botón "Me rindo", si no se dice otra cosa. */
export const INTENTOS_POR_DEFECTO = 3;

/** Quita mayúsculas, tildes, signos y espacios de sobra: "¡París!" y "paris" valen igual. */
export function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function retoPublico(r: Reto): RetoPublico {
  const intentos = "intentos" in r && r.intentos && r.intentos > 0 ? r.intentos : INTENTOS_POR_DEFECTO;
  switch (r.tipo) {
    case "pregunta":
      return { tipo: "pregunta", pregunta: r.pregunta, ...(r.pista && { pista: r.pista }), intentos };
    case "opciones":
      return { tipo: "opciones", pregunta: r.pregunta, opciones: r.opciones, ...(r.pista && { pista: r.pista }), intentos };
    case "memoria":
      return { tipo: "memoria" };
  }
}

export function respuestaCorrecta(r: Reto, respuesta: string): boolean {
  switch (r.tipo) {
    case "pregunta": {
      const n = normalizar(respuesta);
      return !!n && r.respuestas.some((x) => normalizar(x) === n);
    }
    case "opciones":
      return respuesta === String(r.correcta);
    case "memoria":
      return false; // el minijuego se marca aparte
  }
}

/** La solución, para enseñarla cuando se rinde. */
export function solucion(r: Reto): string | null {
  if (r.tipo === "pregunta") return r.respuestas[0] ?? null;
  if (r.tipo === "opciones") return r.opciones[r.correcta] ?? null;
  return null;
}

const nombreCookie = (dia: number, demo: boolean) => `${demo ? "demo-" : ""}reto-${dosCifras(dia)}`;
const firma = (dia: number, demo: boolean) =>
  createHmac("sha256", `${SECRETO}:reto`).update(`${demo ? "demo" : "real"}:${dia}`).digest("hex");

export async function retoSuperado(dia: number, demo: boolean): Promise<boolean> {
  const v = (await cookies()).get(nombreCookie(dia, demo))?.value;
  if (!v) return false;
  const a = createHash("sha256").update(v).digest();
  const b = createHash("sha256").update(firma(dia, demo)).digest();
  return timingSafeEqual(a, b);
}

export async function marcarRetoSuperado(dia: number, demo: boolean): Promise<void> {
  (await cookies()).set(nombreCookie(dia, demo), firma(dia, demo), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
}
