import { leerPuertaSiAbierta } from "@/lib/contenido";
import { imagenesDe } from "@/lib/imagenes";
import { retoSuperado } from "@/lib/reto";
import { faltaCodigo } from "@/lib/codigo";
import { haySesion } from "@/lib/sesion";
import { noEncontrado } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Lista de imágenes de una puerta para que el calendario las vaya descargando antes de abrirla.
 * Solo responde si ya se puede abrir: para las futuras da el mismo 404 que todo lo demás.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ dia: string }> }) {
  const { dia: diaTxt } = await ctx.params;
  if (!/^\d{1,2}$/.test(diaTxt)) return noEncontrado();
  if (!(await haySesion())) return noEncontrado();
  const puerta = await leerPuertaSiAbierta(Number(diaTxt));
  if (!puerta) return noEncontrado();
  // Si es puerta sorpresa y aún no la ha superado, no se adelanta nada de su contenido.
  if ((await faltaCodigo(Number(diaTxt), puerta)) || (puerta.reto && !(await retoSuperado(Number(diaTxt), false)))) return Response.json({ imagenes: [] }, { headers: { "Cache-Control": "private, no-store" } });
  return Response.json({ imagenes: imagenesDe(puerta) }, { headers: { "Cache-Control": "private, no-store" } });
}
