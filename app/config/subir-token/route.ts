import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { esAdmin, usaNube } from "@/lib/admin";
import { noEncontrado } from "@/lib/servirArchivo";
import { TIPOS_MEDIO } from "@/lib/tipos-medio";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TIPOS = [...new Set(Object.values(TIPOS_MEDIO))];
const MAXIMO = 500 * 1024 * 1024;

// Da permiso al navegador del admin para subir UN archivo directo al almacén privado,
// con una URL firmada que caduca. Así los vídeos grandes no pasan por la función de Vercel
// (que tiene límite de 4,5 MB). Funciona tanto con BLOB_READ_WRITE_TOKEN como con OIDC.
export async function POST(req: Request) {
  if (!usaNube() || !(await esAdmin())) return noEncontrado();
  const body = (await req.json()) as HandleUploadPresignedBody;
  try {
    const r = await handleUploadPresigned({
      body,
      request: req,
      getSignedToken: async (pathname) => {
        if (!/^puertas\/(0[1-9]|1\d|2[0-5]|3[1-9]|40)\/[a-z0-9][a-z0-9._-]*$/.test(pathname)) throw new Error("Ruta no válida");
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          allowedContentTypes: TIPOS,
          maximumSizeInBytes: MAXIMO,
          validUntil: Date.now() + 30 * 60 * 1000,
        });
        return { token, urlOptions: { addRandomSuffix: true, allowedContentTypes: TIPOS, maximumSizeInBytes: MAXIMO } };
      },
    });
    return Response.json(r);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
