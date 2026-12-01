"use server";

import { after } from "next/server";
import { ahora, esDiaValido, estadoPuerta } from "@/lib/fechas";
import { registrarIntento } from "@/lib/intentos";
import { haySesion } from "@/lib/sesion";

/** El calendario avisa de que ha tocado una puerta que aún no toca. No devuelve nada útil a propósito. */
export async function apuntarIntento(dia: number): Promise<void> {
  if (!Number.isInteger(dia) || !esDiaValido(dia) || !(await haySesion())) return;
  const t = ahora();
  if (estadoPuerta(dia, t) !== "futura") return;
  after(() => registrarIntento(dia, "toque", t).catch(() => {}));
}
