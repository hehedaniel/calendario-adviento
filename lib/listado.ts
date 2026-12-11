import "server-only";
import { get, list } from "@vercel/blob";
import { revalidateTag, unstable_cache } from "next/cache";

/*
 * En el plan gratuito de Vercel Blob, cada list() y cada put() cuentan como "operación avanzada"
 * (2.000 al mes) y cada lectura que no sale de caché como "operación simple" (10.000 al mes).
 * Si se pasa, Vercel bloquea el almacén 30 días. Por eso los listados y las lecturas de JSON
 * se guardan en la caché de datos de Next y solo se repiten cuando algo cambia (o cada cierto rato).
 */

export interface EntradaNube {
  pathname: string;
  size: number;
  url: string;
}

const etiquetaListado = (prefijo: string) => `nube-lista:${prefijo}`;
const etiquetaTexto = (pathname: string) => `nube-texto:${pathname}`;

async function listarDeVerdad(prefijo: string): Promise<EntradaNube[]> {
  const res: EntradaNube[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix: prefijo, cursor, limit: 1000 });
    res.push(...r.blobs.map((b) => ({ pathname: b.pathname, size: b.size, url: b.url })));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return res;
}

/** Todo lo que cuelga de un prefijo, cacheado. Si falla, lanza (y no se guarda el fallo en caché). */
export function listarNube(prefijo: string, { fresco = false } = {}): Promise<EntradaNube[]> {
  if (fresco) return listarDeVerdad(prefijo);
  return unstable_cache(() => listarDeVerdad(prefijo), ["nube-lista", prefijo], {
    tags: [etiquetaListado(prefijo)],
    revalidate: 600,
  })();
}

/** Contenido de un archivo de texto del almacén, cacheado. null si no existe. Si falla, lanza. */
export function leerTextoCacheado(pathname: string): Promise<string | null> {
  return unstable_cache(
    async () => {
      const r = await get(pathname, { access: "private", useCache: false });
      if (!r || r.statusCode !== 200) return null;
      return await new Response(r.stream).text();
    },
    ["nube-texto", pathname],
    { tags: [etiquetaTexto(pathname)], revalidate: 86_400 },
  )();
}

function caducar(etiqueta: string) {
  try {
    revalidateTag(etiqueta, { expire: 0 });
  } catch {
    // Fuera de una acción o ruta no se puede: la caché caduca sola en unos minutos.
  }
}

/** Llamar después de escribir o borrar algo bajo ese prefijo. */
export const olvidarListado = (prefijo: string) => caducar(etiquetaListado(prefijo));
export const olvidarTexto = (pathname: string) => caducar(etiquetaTexto(pathname));
