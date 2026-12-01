"use server";

import { avisosConfigurados, guardarSuscripcion, suscripcionValida } from "@/lib/avisos";
import { haySesion } from "@/lib/sesion";

/** El móvil se apunta a los avisos de la mañana. */
export async function suscribirAvisos(s: unknown): Promise<{ ok: boolean }> {
  if (!avisosConfigurados() || !(await haySesion()) || !suscripcionValida(s)) return { ok: false };
  await guardarSuscripcion(s);
  return { ok: true };
}
