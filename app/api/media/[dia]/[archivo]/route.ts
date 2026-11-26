import { esDiaValido, estadoPuerta } from "@/lib/fechas";
import { haySesion } from "@/lib/sesion";
import { noEncontrado, servirArchivo } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request, ctx: { params: Promise<{ dia: string; archivo: string }> }) {
  const { dia: diaTxt, archivo } = await ctx.params;
  const dia = Number(diaTxt);

  // Mismo 404 para "no existe", "no toca todavía" y "sin sesión": no se da ninguna pista.
  if (!/^\d{2}$/.test(diaTxt) || !esDiaValido(dia)) return noEncontrado();
  if (!(await haySesion())) return noEncontrado();
  if (estadoPuerta(dia) !== "abierta") return noEncontrado();

  return servirArchivo(req, dia, decodeURIComponent(archivo), "private, max-age=3600");
}
