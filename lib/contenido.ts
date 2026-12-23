import "server-only";
import { soloLectura } from "./admin";
import { leerPuertaSinComprobar, secretaDesbloqueada } from "./almacen";
import { DIA_SECRETO } from "./secreta-dia";
import { dosCifras } from "./contenido-rutas";
import { esDiaValido, estadoPuerta } from "./fechas";
import type { Bloque, Puerta } from "./tipos";

export { CARPETA_CONTENIDO, dosCifras } from "./contenido-rutas";

// En solo lectura los medios van como archivos estáticos (public/medios/NN/…): no pasan por ninguna función
// y no cuentan para el tamaño máximo de las funciones de Vercel.
const urlMedio = (dia: number, archivo: string, base: string) =>
  `${base === "/api/media" && soloLectura() ? "/medios" : base}/${dosCifras(dia)}/${encodeURIComponent(archivo)}`;

function resolverMedios(dia: number, b: Bloque, base: string): Bloque {
  const u = (a: string) => urlMedio(dia, a, base);
  switch (b.tipo) {
    case "foto":
    case "audio":
      return { ...b, archivo: u(b.archivo) };
    case "fotos":
      return { ...b, archivos: b.archivos.map(u) };
    case "steam":
      return { ...b, archivo: b.archivo ? u(b.archivo) : undefined };
    case "video":
      return {
        ...b,
        archivo: b.archivo ? u(b.archivo) : undefined,
        poster: b.poster ? u(b.poster) : undefined,
        porTema: b.porTema ? Object.fromEntries(Object.entries(b.porTema).map(([k, v]) => [k, u(v as string)])) : undefined,
      };
    default:
      return b;
  }
}

export function resolverPuerta(dia: number, puerta: Puerta | null, base: string): Puerta {
  if (!puerta) return { titulo: `Puerta ${dia}`, bloques: [{ tipo: "texto", texto: "Esta puerta todavía está vacía." }] };
  const reto = puerta.reto?.tipo === "puzle" ? { ...puerta.reto, foto: urlMedio(dia, puerta.reto.foto, base) } : puerta.reto;
  return { ...puerta, ...(reto && { reto }), bloques: (puerta.bloques ?? []).map((b) => resolverMedios(dia, b, base)) };
}

async function leerYResolver(dia: number, base: string): Promise<Puerta> {
  return resolverPuerta(dia, await leerPuertaSinComprobar(dia), base);
}

/**
 * Devuelve el contenido de la puerta SOLO si ya se puede abrir (según la hora del servidor).
 * Si no, devuelve null y el contenido ni siquiera se lee.
 */
export async function leerPuertaSiAbierta(dia: number): Promise<Puerta | null> {
  if (!esDiaValido(dia) || estadoPuerta(dia) !== "abierta") return null;
  return leerYResolver(dia, "/api/media");
}

/** La puerta secreta, solo si está desbloqueada. Bloqueada no se lee ni se dice nada. */
export async function leerPuertaSecreta(): Promise<Puerta | null> {
  if (!(await secretaDesbloqueada())) return null;
  return leerYResolver(DIA_SECRETO, "/api/media");
}

/** Para la vista previa del panel. Quien llama tiene que haber comprobado que es admin. */
export async function leerPuertaParaVistaPrevia(dia: number): Promise<Puerta> {
  return leerYResolver(dia, "/config/media");
}
