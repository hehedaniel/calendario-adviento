import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { esAdmin, usaNube } from "@/lib/admin";
import { noEncontrado } from "@/lib/servirArchivo";
import { TIPOS_MEDIO } from "@/lib/tipos-medio";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Da permiso al navegador del admin para subir UN archivo directo al almacén privado.
// Así los vídeos grandes no pasan por la función de Vercel (que tiene límite de 4,5 MB).
export async function POST(req: Request) {
  if (!usaNube() || !(await esAdmin())) return noEncontrado();
  const body = (await req.json()) as HandleUploadBody;
  try {
    const r = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^puertas\/(0[1-9]|1\d|2[0-4])\/[a-z0-9][a-z0-9._-]*$/.test(pathname)) throw new Error("Ruta no válida");
        return {
          allowedContentTypes: [...new Set(Object.values(TIPOS_MEDIO))],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(r);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
