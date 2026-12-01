"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { esAdmin } from "@/lib/admin";
import { secretaDesbloqueada } from "@/lib/almacen";
import { ahora, esDiaValido, estadoPuerta } from "@/lib/fechas";
import { dispositivoDe } from "@/lib/intentos";
import { REACCIONES, registrarApertura, registrarRespuesta, registrarVisita } from "@/lib/registro";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { haySesion } from "@/lib/sesion";

/** Solo puertas que de verdad se pueden abrir ahora (y la secreta si está desbloqueada). */
async function puertaAbierta(dia: number): Promise<boolean> {
  if (!Number.isInteger(dia) || !(await haySesion())) return false;
  if (dia === DIA_SECRETO) return secretaDesbloqueada();
  return esDiaValido(dia) && estadoPuerta(dia) === "abierta";
}

/** La web avisa la primera vez que abre una puerta en ese aparato. */
export async function apuntarApertura(dia: number): Promise<void> {
  if (!(await puertaAbierta(dia))) return;
  const quien = (await esAdmin()) ? "tu" : "ella";
  const dispositivo = dispositivoDe((await headers()).get("user-agent"));
  const t = ahora();
  after(() => registrarApertura({ t, dia, quien, dispositivo }).catch((e) => console.error("No se pudo apuntar la apertura", e)));
}

export async function responderPuerta(dia: number, reaccion: string | null, nota: string): Promise<{ ok: boolean }> {
  if (!(await puertaAbierta(dia))) return { ok: false };
  const r = reaccion && (REACCIONES as readonly string[]).includes(reaccion) ? reaccion : undefined;
  const n = String(nota ?? "").trim().slice(0, 500) || undefined;
  if (!r && !n) return { ok: false };
  const quien = (await esAdmin()) ? "tu" : "ella";
  try {
    await registrarRespuesta({ t: ahora(), dia, quien, reaccion: r, nota: n });
    return { ok: true };
  } catch (e) {
    console.error("No se pudo guardar la respuesta", e);
    return { ok: false };
  }
}

/** Ha entrado al calendario (dia 0) o ha vuelto a mirar una puerta ya abierta. El navegador ya evita repetirlo cada poco. */
export async function apuntarVisita(dia: number): Promise<void> {
  if (dia === 0 ? !(await haySesion()) : !(await puertaAbierta(dia))) return;
  const quien = (await esAdmin()) ? "tu" : "ella";
  const dispositivo = dispositivoDe((await headers()).get("user-agent"));
  const t = ahora();
  after(() => registrarVisita({ t, dia, quien, dispositivo }).catch((e) => console.error("No se pudo apuntar la visita", e)));
}
