import "server-only";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { get } from "@vercel/blob";
import { usaNube } from "./admin";
import { CARPETA_CONTENIDO, dosCifras } from "./contenido-rutas";
import { rutaNube } from "./nombres";
import { TIPOS_MEDIO, extension, nombreValido } from "./tipos-medio";

// Las funciones de Vercel no pueden responder más de ~4,5 MB de golpe.
// Audio y vídeo se sirven por trozos (Range), así que cada respuesta va por debajo.
const TROZO_MAX = 4 * 1024 * 1024;

export const noEncontrado = () =>
  new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Recorta el rango pedido para que nunca pase de TROZO_MAX. */
function rangoAcotado(rango: string | null, tam: number | null, forzar: boolean): { inicio: number; fin: number | null } | null {
  const m = rango?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m && !forzar) return null;
  let inicio = 0;
  let fin: number | null = null;
  if (m) {
    if (m[1] === "" && m[2] !== "") {
      if (tam === null) return { inicio: -Number(m[2]), fin: null };
      inicio = Math.max(0, tam - Number(m[2]));
    } else {
      inicio = Number(m[1] || 0);
      if (m[2] !== "") fin = Number(m[2]);
    }
  }
  const tope = inicio + TROZO_MAX - 1;
  fin = fin === null ? tope : Math.min(fin, tope);
  if (tam !== null) fin = Math.min(fin, tam - 1);
  return { inicio, fin };
}

/** Sirve un medio de la puerta (nube primero, luego repo) con soporte de Range. Quien llama ya ha comprobado si se puede. */
export async function servirArchivo(
  req: Request,
  dia: number,
  nombre: string,
  cache: string,
  /** Si se indica, se sirve SOLO desde esta carpeta y nunca se mira la nube (la demo). */
  soloCarpeta?: string,
): Promise<Response> {
  if (!nombreValido(nombre)) return noEncontrado();
  const tipo = TIPOS_MEDIO[extension(nombre)];
  const esMultimedia = tipo.startsWith("audio/") || tipo.startsWith("video/");
  const base: Record<string, string> = {
    "Content-Type": tipo,
    "Accept-Ranges": "bytes",
    "Cache-Control": cache,
    "X-Content-Type-Options": "nosniff",
  };

  if (!soloCarpeta && usaNube()) {
    const r = rangoAcotado(req.headers.get("range"), null, esMultimedia);
    const cabeceraRango = r ? (r.inicio < 0 ? `bytes=${r.inicio}` : `bytes=${r.inicio}-${r.fin}`) : undefined;
    try {
      const res = await get(rutaNube(dia, nombre), { access: "private", headers: cabeceraRango ? { Range: cabeceraRango } : undefined });
      if (res && res.statusCode === 200) {
        const cr = res.headers.get("content-range");
        const cl = res.headers.get("content-length");
        return new Response(res.stream, {
          status: cr ? 206 : 200,
          headers: { ...base, ...(cr && { "Content-Range": cr }), ...(cl && { "Content-Length": cl }) },
        });
      }
    } catch {}
  }

  const ruta = path.join(/*turbopackIgnore: true*/ soloCarpeta ?? CARPETA_CONTENIDO, dosCifras(dia), nombre);
  let tam: number;
  try {
    const s = await stat(ruta);
    if (!s.isFile()) return noEncontrado();
    tam = s.size;
  } catch {
    return noEncontrado();
  }

  const rango = req.headers.get("range");
  const r = rangoAcotado(rango, tam, esMultimedia && (!!rango || tam > TROZO_MAX));
  if (r) {
    const fin = r.fin ?? tam - 1;
    if (r.inicio >= tam || r.inicio > fin) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${tam}` } });
    }
    const flujo = Readable.toWeb(createReadStream(ruta, { start: r.inicio, end: fin })) as ReadableStream;
    return new Response(flujo, {
      status: 206,
      headers: { ...base, "Content-Range": `bytes ${r.inicio}-${fin}/${tam}`, "Content-Length": String(fin - r.inicio + 1) },
    });
  }
  const flujo = Readable.toWeb(createReadStream(ruta)) as ReadableStream;
  return new Response(flujo, { status: 200, headers: { ...base, "Content-Length": String(tam) } });
}
