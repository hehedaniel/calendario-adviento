import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { PIN, SECRETO } from "./config";

export const COOKIE_SESION = "sesion";

export const pinActivado = () => PIN.length > 0;

function firma(): string {
  return createHmac("sha256", `${SECRETO}:${PIN}`).update("calendario-adviento").digest("hex");
}

function iguales(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function pinCorrecto(intento: string): boolean {
  return pinActivado() && iguales(intento.trim(), PIN);
}

export function valorCookie(): string {
  return firma();
}

/** true si no hay PIN o si la cookie de sesión es válida. */
export async function haySesion(): Promise<boolean> {
  if (!pinActivado()) return true;
  const valor = (await cookies()).get(COOKIE_SESION)?.value;
  return !!valor && iguales(valor, firma());
}
