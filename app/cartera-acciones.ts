"use server";

import { revalidatePath } from "next/cache";
import { soloAdmin } from "@/lib/admin";
import { leerPuertaSinComprobar } from "@/lib/almacen";
import { canjear, devolverCanje } from "@/lib/canjes";
import { ahora, esDiaValido, estadoPuerta } from "@/lib/fechas";
import { retoSuperado } from "@/lib/reto";
import { faltaCodigo } from "@/lib/codigo";
import { haySesion } from "@/lib/sesion";

/** Ella canjea un vale. Solo de puertas que ya puede ver; te avisa por Telegram si lo tienes puesto. */
export async function canjearVale(dia: number, i: number): Promise<{ ok: boolean; t?: number }> {
  if (!(await haySesion()) || !esDiaValido(dia) || estadoPuerta(dia) === "futura" || !Number.isInteger(i)) return { ok: false };
  const p = await leerPuertaSinComprobar(dia);
  const b = p?.bloques?.[i];
  if (!p || b?.tipo !== "vale") return { ok: false };
  if (p.reto && !(await retoSuperado(dia, false))) return { ok: false };
  if (await faltaCodigo(dia, p)) return { ok: false };
  const t = await canjear(dia, i, b.texto, ahora());
  revalidatePath("/cartera");
  return { ok: true, t };
}

export async function devolverValeAccion(clave: string): Promise<{ ok: boolean }> {
  await soloAdmin();
  if (!/^\d{2}-\d+$/.test(clave)) return { ok: false };
  await devolverCanje(clave);
  revalidatePath("/config");
  revalidatePath("/cartera");
  return { ok: true };
}
