"use server";

import { leerPuertaSecreta, leerPuertaSiAbierta } from "@/lib/contenido";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { leerPuertaDemo } from "@/lib/demo";
import { esDiaValido } from "@/lib/fechas";
import { marcarRetoSuperado, respuestaCorrecta, solucion } from "@/lib/reto";
import { haySesion } from "@/lib/sesion";
import type { Reto } from "@/lib/tipos";

/**
 * El reto se lee y se comprueba aquí, en el servidor. En la web real, solo si hay sesión
 * y la puerta ya se puede abrir por fecha: el reto nunca se salta el bloqueo.
 */
async function leerReto(dia: number, demo: boolean): Promise<Reto | null | undefined> {
  if (dia === DIA_SECRETO && !demo) {
    if (!(await haySesion())) return undefined;
    const secreta = await leerPuertaSecreta();
    return secreta ? (secreta.reto ?? null) : undefined;
  }
  if (!esDiaValido(dia)) return undefined;
  if (demo) return (await leerPuertaDemo(dia)).reto ?? null;
  if (!(await haySesion())) return undefined;
  const puerta = await leerPuertaSiAbierta(dia);
  if (!puerta) return undefined;
  return puerta.reto ?? null;
}

/**
 * Comprueba la respuesta. Con `abrir`, además deja la puerta abierta (la cookie hace que la página
 * se recargue ya con el contenido); sin él, solo dice si es correcta, para celebrarlo antes.
 */
export async function responderReto(dia: number, respuesta: string, demo: boolean, abrir = false): Promise<{ ok: boolean }> {
  const reto = await leerReto(dia, demo);
  if (reto === undefined) return { ok: false };
  if (reto === null || respuestaCorrecta(reto, String(respuesta ?? "").slice(0, 200))) {
    if (abrir) await marcarRetoSuperado(dia, demo);
    return { ok: true };
  }
  await new Promise((r) => setTimeout(r, 500));
  return { ok: false };
}

/** Al rendirse: primero se le enseña la solución… */
export async function solucionReto(dia: number, demo: boolean): Promise<{ ok: boolean; solucion?: string | null }> {
  const reto = await leerReto(dia, demo);
  if (reto === undefined) return { ok: false };
  return { ok: true, solucion: reto ? solucion(reto) : null };
}

/** …y luego, con el botón, se abre la puerta. */
export async function rendirseReto(dia: number, demo: boolean): Promise<{ ok: boolean }> {
  const reto = await leerReto(dia, demo);
  if (reto === undefined) return { ok: false };
  await marcarRetoSuperado(dia, demo);
  return { ok: true };
}

export async function superarMinijuego(dia: number, demo: boolean): Promise<{ ok: boolean }> {
  const reto = await leerReto(dia, demo);
  if (reto === undefined || (reto && reto.tipo !== "memoria")) return { ok: false };
  await marcarRetoSuperado(dia, demo);
  return { ok: true };
}

/** Solo la demo: al reiniciar las puertas, se olvidan también los retos superados. */
export async function reiniciarRetosDemo(): Promise<void> {
  const { cookies } = await import("next/headers");
  const c = await cookies();
  for (const k of c.getAll()) if (k.name.startsWith("demo-reto-")) c.delete(k.name);
}
