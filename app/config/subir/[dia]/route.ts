import { esAdmin } from "@/lib/admin";
import { esDiaValido } from "@/lib/fechas";
import { guardarSubidaLocal } from "@/lib/panel";
import { noEncontrado } from "@/lib/servirArchivo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Subida a content/ cuando trabajas en local sin almacén en la nube.
export async function POST(req: Request, ctx: { params: Promise<{ dia: string }> }) {
  if (!(await esAdmin())) return noEncontrado();
  const dia = Number((await ctx.params).dia);
  if (!esDiaValido(dia)) return noEncontrado();
  const datos = await req.formData();
  const resultados = [];
  for (const valor of datos.getAll("archivos")) {
    if (valor instanceof File && valor.size > 0) resultados.push(await guardarSubidaLocal(dia, valor));
  }
  return Response.json(resultados);
}
