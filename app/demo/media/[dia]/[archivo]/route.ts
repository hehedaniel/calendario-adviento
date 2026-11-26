import { CARPETA_DEMO } from "@/lib/demo";
import { esDiaValido } from "@/lib/fechas";
import { noEncontrado, servirArchivo } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Medios de la demo: solo salen de content-demo, nunca de la nube ni de content.
export async function GET(req: Request, ctx: { params: Promise<{ dia: string; archivo: string }> }) {
  const { dia: diaTxt, archivo } = await ctx.params;
  const dia = Number(diaTxt);
  if (!/^\d{2}$/.test(diaTxt) || !esDiaValido(dia)) return noEncontrado();
  return servirArchivo(req, dia, decodeURIComponent(archivo), "public, max-age=3600", CARPETA_DEMO);
}
