import { leerPuertaDemo } from "@/lib/demo";
import { esDiaValido } from "@/lib/fechas";
import { imagenesDe } from "@/lib/imagenes";
import { noEncontrado } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ dia: string }> }) {
  const { dia: diaTxt } = await ctx.params;
  const dia = Number(diaTxt);
  if (!/^\d{1,2}$/.test(diaTxt) || !esDiaValido(dia)) return noEncontrado();
  const puerta = await leerPuertaDemo(dia);
  return Response.json({ imagenes: puerta.reto ? [] : imagenesDe(puerta) });
}
