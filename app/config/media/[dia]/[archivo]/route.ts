import { esAdmin } from "@/lib/admin";
import { esDiaValido } from "@/lib/fechas";
import { noEncontrado, servirArchivo } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Medios para el panel y su vista previa: solo para el admin, sin mirar la fecha.
export async function GET(req: Request, ctx: { params: Promise<{ dia: string; archivo: string }> }) {
  if (!(await esAdmin())) return noEncontrado();
  const { dia: diaTxt, archivo } = await ctx.params;
  const dia = Number(diaTxt);
  if (!/^\d{2}$/.test(diaTxt) || !esDiaValido(dia)) return noEncontrado();
  return servirArchivo(req, dia, decodeURIComponent(archivo), "private, no-store");
}
