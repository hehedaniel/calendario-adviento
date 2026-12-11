import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SECRETO } from "./config";
import { dosCifras } from "./contenido-rutas";
import { normalizar } from "./reto";
import type { Puerta } from "./tipos";

// Puerta con código: aunque ya toque por fecha, no se ve nada hasta escribir el código
// (por ejemplo, el de la notita de un regalo). Se comprueba aquí y se recuerda con una cookie.

const sinEspacios = (s: string) => normalizar(s).replace(/ /g, "");

export function codigoCoincide(codigo: string, intento: string): boolean {
  const a = sinEspacios(codigo);
  const b = sinEspacios(intento.slice(0, 100));
  if (!a || !b) return false;
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

const nombreCookie = (dia: number) => `codigo-${dosCifras(dia)}`;
// La firma incluye el código: si lo cambias en el panel, la puerta vuelve a pedirlo.
const firma = (dia: number, codigo: string) =>
  createHmac("sha256", `${SECRETO}:codigo`).update(`${dia}:${sinEspacios(codigo)}`).digest("hex");

export async function codigoAcertado(dia: number, codigo: string): Promise<boolean> {
  const v = (await cookies()).get(nombreCookie(dia))?.value;
  if (!v) return false;
  const a = createHash("sha256").update(v).digest();
  const b = createHash("sha256").update(firma(dia, codigo)).digest();
  return timingSafeEqual(a, b);
}

export async function marcarCodigoAcertado(dia: number, codigo: string): Promise<void> {
  (await cookies()).set(nombreCookie(dia), firma(dia, codigo), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
}

/** ¿Le falta todavía el código a esta puerta? */
export async function faltaCodigo(dia: number, p: Puerta | null | undefined): Promise<boolean> {
  return !!p?.codigo && !(await codigoAcertado(dia, p.codigo));
}

/** Lo que puede viajar al navegador: la puerta sin el código. */
export function sinCodigo(p: Puerta): Puerta {
  const { codigo: _codigo, ...resto } = p;
  return resto;
}
