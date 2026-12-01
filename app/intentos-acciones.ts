"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { esAdmin } from "@/lib/admin";
import { ahora, esDiaValido, estadoPuerta } from "@/lib/fechas";
import { dispositivoDe, registrarIntento } from "@/lib/intentos";
import { haySesion } from "@/lib/sesion";

/** El calendario avisa de que ha tocado una puerta que aún no toca. No devuelve nada útil a propósito. */
export async function apuntarIntento(dia: number): Promise<void> {
  if (!Number.isInteger(dia) || !esDiaValido(dia) || !(await haySesion())) return;
  const t = ahora();
  if (estadoPuerta(dia, t) !== "futura") return;
  const quien = (await esAdmin()) ? "tu" : "ella";
  const dispositivo = dispositivoDe((await headers()).get("user-agent"));
  after(() => registrarIntento(dia, "toque", t, quien, dispositivo).catch((e) => console.error("No se pudo apuntar el intento", e)));
}
