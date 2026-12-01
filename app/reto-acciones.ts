"use server";

import { esAdmin } from "@/lib/admin";
import { leerPuertaParaVistaPrevia, leerPuertaSecreta, leerPuertaSiAbierta } from "@/lib/contenido";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { leerPuertaDemo } from "@/lib/demo";
import { esDiaPanel, esDiaValido } from "@/lib/fechas";
import { marcarRetoSuperado, respuestaCorrecta, solucion } from "@/lib/reto";
import { haySesion } from "@/lib/sesion";
import type { Reto } from "@/lib/tipos";

/** "prueba" es la vista previa del panel: se comprueba igual, pero no se guarda nada. */
export type DondeReto = "real" | "demo" | "prueba";

/**
 * El reto se lee y se comprueba aquí, en el servidor. En la web real, solo si hay sesión
 * y la puerta ya se puede abrir por fecha: el reto nunca se salta el bloqueo.
 * En la vista previa, solo con el panel abierto (admin).
 */
async function leerReto(dia: number, donde: DondeReto): Promise<Reto | null | undefined> {
  if (donde === "prueba") {
    if (!esDiaPanel(dia) || !(await esAdmin())) return undefined;
    return (await leerPuertaParaVistaPrevia(dia)).reto ?? null;
  }
  const demo = donde === "demo";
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

/** Deja la cookie de "superado". En la vista previa no: así se puede repetir y no se le abre a ella. */
async function marcar(dia: number, donde: DondeReto): Promise<void> {
  if (donde !== "prueba") await marcarRetoSuperado(dia, donde === "demo");
}

/**
 * Comprueba la respuesta. Con `abrir`, además deja la puerta abierta (la cookie hace que la página
 * se recargue ya con el contenido); sin él, solo dice si es correcta, para celebrarlo antes.
 */
export async function responderReto(dia: number, respuesta: string, donde: DondeReto, abrir = false): Promise<{ ok: boolean }> {
  const reto = await leerReto(dia, donde);
  if (reto === undefined) return { ok: false };
  if (reto === null || respuestaCorrecta(reto, String(respuesta ?? "").slice(0, 200))) {
    if (abrir) await marcar(dia, donde);
    return { ok: true };
  }
  await new Promise((r) => setTimeout(r, 500));
  return { ok: false };
}

/** Al rendirse: primero se le enseña la solución… */
export async function solucionReto(dia: number, donde: DondeReto): Promise<{ ok: boolean; solucion?: string | null }> {
  const reto = await leerReto(dia, donde);
  if (reto === undefined) return { ok: false };
  return { ok: true, solucion: reto ? solucion(reto) : null };
}

/** …y luego, con el botón, se abre la puerta. */
export async function rendirseReto(dia: number, donde: DondeReto): Promise<{ ok: boolean }> {
  const reto = await leerReto(dia, donde);
  if (reto === undefined) return { ok: false };
  await marcar(dia, donde);
  return { ok: true };
}

export async function superarMinijuego(dia: number, donde: DondeReto): Promise<{ ok: boolean }> {
  const reto = await leerReto(dia, donde);
  if (reto === undefined || (reto && !["memoria", "puzle", "sopa"].includes(reto.tipo))) return { ok: false };
  await marcar(dia, donde);
  return { ok: true };
}

/** Solo la demo: al reiniciar las puertas, se olvidan también los retos superados. */
export async function reiniciarRetosDemo(): Promise<void> {
  const { cookies } = await import("next/headers");
  const c = await cookies();
  for (const k of c.getAll()) if (k.name.startsWith("demo-reto-")) c.delete(k.name);
}
