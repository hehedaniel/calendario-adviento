"use server";

import { leerPuertaSiAbierta } from "@/lib/contenido";
import { codigoCoincide, marcarCodigoAcertado } from "@/lib/codigo";
import { esDiaValido } from "@/lib/fechas";
import { haySesion } from "@/lib/sesion";

/** Solo con sesión y con la puerta ya abierta por fecha: el código nunca se salta el horario. */
export async function probarCodigo(dia: number, intento: string): Promise<{ ok: boolean }> {
  if (!esDiaValido(dia) || !(await haySesion())) return { ok: false };
  const puerta = await leerPuertaSiAbierta(dia);
  if (!puerta?.codigo) return { ok: false };
  if (!codigoCoincide(puerta.codigo, String(intento ?? ""))) {
    await new Promise((r) => setTimeout(r, 800));
    return { ok: false };
  }
  await marcarCodigoAcertado(dia, puerta.codigo);
  return { ok: true };
}
