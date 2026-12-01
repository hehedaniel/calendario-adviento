import { secretaDesbloqueada } from "@/lib/almacen";
import { albumDisponible, esDiaValido, estadoPuerta } from "@/lib/fechas";
import { DIA_SECRETO } from "@/lib/secreta-dia";
import { haySesion } from "@/lib/sesion";
import { noEncontrado, servirArchivo } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request, ctx: { params: Promise<{ dia: string; archivo: string }> }) {
  const { dia: diaTxt, archivo } = await ctx.params;
  const dia = Number(diaTxt);

  // Mismo 404 para "no existe", "no toca todavía" y "sin sesión": no se da ninguna pista.
  if (!/^\d{2}$/.test(diaTxt)) return noEncontrado();
  if (!(await haySesion())) return noEncontrado();
  if (dia === DIA_SECRETO) {
    if (!(await secretaDesbloqueada())) return noEncontrado();
  } else if (!esDiaValido(dia) || (estadoPuerta(dia) !== "abierta" && !albumDisponible())) return noEncontrado();

  return servirArchivo(req, dia, decodeURIComponent(archivo), "private, max-age=3600");
}
