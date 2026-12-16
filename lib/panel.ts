import "server-only";
import { soloAdmin, usaNube } from "./admin";
import { esMovible } from "./fechas";
import * as almacen from "./almacen";
import { extension, nombreValido } from "./tipos-medio";
import { nombreSeguro } from "./nombres";
import { DIA_SECRETO } from "./secreta-dia";
import { APERTURAS, TEMAS, type Ajustes, type Bloque, type Puerta, type Reto } from "./tipos";

export type { Archivo } from "./almacen";

export async function leerAjustesPanel(): Promise<Ajustes> {
  await soloAdmin();
  return almacen.leerAjustes();
}

export async function escribirAjustes(a: Ajustes): Promise<void> {
  await soloAdmin();
  await almacen.guardarAjustes(a);
}

export async function leerSecretaPanel(): Promise<almacen.EstadoSecreta> {
  await soloAdmin();
  return almacen.leerEstadoSecreta();
}

export async function escribirSecreta(e: almacen.EstadoSecreta): Promise<almacen.EstadoSecreta> {
  await soloAdmin();
  return almacen.guardarEstadoSecreta(e);
}

export async function leerPuertaCruda(dia: number): Promise<Puerta | null> {
  await soloAdmin();
  return almacen.leerPuertaSinComprobar(dia);
}

export async function listarArchivos(dia: number, opciones?: { fresco?: boolean }) {
  await soloAdmin();
  return almacen.listarArchivos(dia, opciones);
}

/** Versiones del vídeo según el diseño que tenga ella. Solo las que apuntan a un archivo que existe. */
function porTemaLimpio(x: unknown, archivo: (s: unknown) => string) {
  if (!x || typeof x !== "object") return null;
  const limpio = Object.fromEntries(
    TEMAS.map((tema) => [tema, archivo((x as Record<string, unknown>)[tema])] as const).filter(([, v]) => v),
  );
  return Object.keys(limpio).length ? { porTema: limpio } : null;
}

function limpiarBloque(b: Bloque, existentes: Set<string>): Bloque | null {
  const t = (s: unknown) => (typeof s === "string" ? s.trim() : "");
  const archivo = (s: unknown) => (existentes.has(t(s)) ? t(s) : "");
  switch (b.tipo) {
    case "foto":
      return archivo(b.archivo) ? { tipo: "foto", archivo: archivo(b.archivo), ...(t(b.pie) && { pie: t(b.pie) }) } : null;
    case "fotos": {
      const lista = (b.archivos ?? []).map(archivo).filter(Boolean);
      return lista.length ? { tipo: "fotos", archivos: lista, ...(t(b.pie) && { pie: t(b.pie) }) } : null;
    }
    case "carta":
      return t(b.texto) ? { tipo: "carta", texto: t(b.texto), ...(t(b.firma) && { firma: t(b.firma) }) } : null;
    case "audio":
      return archivo(b.archivo) ? { tipo: "audio", archivo: archivo(b.archivo), ...(t(b.titulo) && { titulo: t(b.titulo) }) } : null;
    case "video":
      if (!archivo(b.archivo) && !t(b.youtube)) return null;
      return {
        tipo: "video",
        ...(archivo(b.archivo) ? { archivo: archivo(b.archivo) } : { youtube: t(b.youtube) }),
        ...(archivo(b.poster) && { poster: archivo(b.poster) }),
        ...(t(b.titulo) && { titulo: t(b.titulo) }),
        ...(archivo(b.archivo) && porTemaLimpio(b.porTema, archivo)),
      };
    case "vale":
      return t(b.texto) ? { tipo: "vale", texto: t(b.texto), ...(t(b.detalle) && { detalle: t(b.detalle) }) } : null;
    case "cancion":
      return t(b.url) ? { tipo: "cancion", url: t(b.url), ...(t(b.texto) && { texto: t(b.texto) }) } : null;
    case "texto":
      return t(b.texto) ? { tipo: "texto", texto: t(b.texto) } : null;
    case "steam": {
      const url = t(b.url);
      return t(b.juego)
        ? {
            tipo: "steam",
            juego: t(b.juego).slice(0, 120),
            ...(/^https:\/\/store\.steampowered\.com\/app\/\d+/.test(url) && { url }),
            ...(archivo(b.archivo) && { archivo: archivo(b.archivo) }),
          }
        : null;
    }
    default:
      return null;
  }
}

function limpiarReto(r: Reto | undefined, existentes: Set<string>): Reto | null {
  if (!r) return null;
  const t = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, 500) : "");
  const intentos = Math.min(10, Math.max(1, Math.round(Number((r as { intentos?: number }).intentos) || 3)));
  const pista = t((r as { pista?: string }).pista);
  switch (r.tipo) {
    case "pregunta": {
      const respuestas = (Array.isArray(r.respuestas) ? r.respuestas : []).map(t).filter(Boolean);
      if (!t(r.pregunta) || !respuestas.length) return null;
      return { tipo: "pregunta", pregunta: t(r.pregunta), respuestas, ...(pista && { pista }), intentos };
    }
    case "opciones": {
      const opciones = (Array.isArray(r.opciones) ? r.opciones : []).map(t).filter(Boolean);
      const correcta = Number(r.correcta);
      if (!t(r.pregunta) || opciones.length < 2 || !(correcta >= 0 && correcta < opciones.length)) return null;
      return { tipo: "opciones", pregunta: t(r.pregunta), opciones, correcta, ...(pista && { pista }), intentos };
    }
    case "memoria":
      return { tipo: "memoria" };
    case "puzle": {
      const foto = t(r.foto);
      if (!existentes.has(foto)) return null;
      return { tipo: "puzle", foto, ...(Number(r.piezas) === 4 && { piezas: 4 }) };
    }
    case "sopa": {
      const palabras = (Array.isArray(r.palabras) ? r.palabras : []).map(t).filter(Boolean).slice(0, 10);
      return palabras.length ? { tipo: "sopa", palabras } : null;
    }
    default:
      return null;
  }
}

function limpiarLugar(l: Puerta["lugar"]): Puerta["lugar"] | null {
  if (!l) return null;
  const nombre = typeof l.nombre === "string" ? l.nombre.trim().slice(0, 80) : "";
  const lat = typeof l.lat === "number" ? l.lat : NaN;
  const lon = typeof l.lon === "number" ? l.lon : NaN;
  if (!nombre || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return null;
  const nota = typeof l.nota === "string" ? l.nota.trim().slice(0, 300) : "";
  return { nombre, lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6, ...(nota && { nota }) };
}

export async function escribirPuerta(dia: number, p: Puerta): Promise<Puerta> {
  await soloAdmin();
  const existentes = new Set((await almacen.listarArchivos(dia, { fresco: true })).map((a) => a.nombre));
  const limpia: Puerta = {
    titulo: p.titulo?.trim() || (dia === DIA_SECRETO ? "Puerta secreta" : `Puerta ${dia}`),
    ...(p.subtitulo?.trim() && { subtitulo: p.subtitulo.trim() }),
    ...(p.apertura && p.apertura !== "auto" && APERTURAS.includes(p.apertura) && { apertura: p.apertura }),
    bloques: (p.bloques ?? []).map((b) => limpiarBloque(b, existentes)).filter((b): b is Bloque => !!b),
  };
  const reto = limpiarReto(p.reto, existentes);
  if (reto) limpia.reto = reto;
  const pista = typeof p.pistaManana === "string" ? p.pistaManana.trim().slice(0, 300) : "";
  if (pista && dia < 24) limpia.pistaManana = pista;
  const pegatina = typeof p.pegatina === "string" ? [...p.pegatina.trim()].slice(0, 8).join("") : "";
  if (pegatina) limpia.pegatina = pegatina;
  const lugar = limpiarLugar(p.lugar);
  if (lugar) limpia.lugar = lugar;
  const codigo = typeof p.codigo === "string" ? p.codigo.trim().slice(0, 40) : "";
  if (codigo && dia !== DIA_SECRETO) limpia.codigo = codigo;
  await almacen.guardarPuerta(dia, limpia);
  return limpia;
}

/** Subida en local sin nube (npm run dev sin Blob). Las fotos que no vengan ya en .webp se convierten con sharp. */
export async function guardarSubidaLocal(dia: number, archivo: File): Promise<almacen.Archivo | { error: string }> {
  await soloAdmin();
  if (usaNube()) return { error: "Con almacén en la nube las subidas van directas desde el navegador" };
  let nombre = nombreSeguro(archivo.name);
  let datos: Buffer = Buffer.from(await archivo.arrayBuffer());
  const ext = extension(nombre);
  if ([".jpg", ".jpeg", ".png", ".heic", ".heif", ".avif"].includes(ext)) {
    try {
      const sharp = (await import("sharp")).default;
      datos = await sharp(datos).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      nombre = nombre.slice(0, -ext.length) + ".webp";
    } catch {
      if (ext === ".heic" || ext === ".heif") return { error: `${archivo.name}: no he podido convertir la foto HEIC. Expórtala como JPG.` };
    }
  }
  if (!nombreValido(nombre)) return { error: `${archivo.name}: tipo de archivo no admitido` };
  const punto = nombre.lastIndexOf(".");
  for (let i = 2; await almacen.existeArchivoLocal(dia, nombre); i++) nombre = `${nombre.slice(0, punto).replace(/-\d+$/, "")}-${i}${nombre.slice(punto)}`;
  await almacen.guardarArchivoLocal(dia, nombre, datos);
  const tipo = extension(nombre);
  return {
    nombre,
    bytes: datos.length,
    origen: "repo",
    tipo: [".mp3", ".m4a", ".aac", ".ogg"].includes(tipo) ? "audio" : [".mp4", ".webm", ".mov"].includes(tipo) ? "video" : "imagen",
  };
}

export async function borrarArchivo(dia: number, nombre: string): Promise<{ ok: boolean; error?: string }> {
  await soloAdmin();
  const a = (await almacen.listarArchivos(dia, { fresco: true })).find((x) => x.nombre === nombre);
  if (!a) return { ok: false, error: "No existe" };
  if (a.origen === "repo" && process.env.NODE_ENV !== "development") return { ok: false, error: "Ese archivo está en el repositorio: bórralo desde tu ordenador" };
  await almacen.borrarArchivo(dia, a);
  return { ok: true };
}

/** Pasa un día preparado a una puerta (o cambia dos puertas entre sí). Solo con huecos que ella aún no puede ver. */
export async function intercambiar(a: number, b: number): Promise<{ ok: boolean; error?: string }> {
  await soloAdmin();
  if (a === b) return { ok: false, error: "Es el mismo sitio" };
  if (!esMovible(a) || !esMovible(b)) return { ok: false, error: "Solo se puede mover entre días preparados y puertas que aún no tocan" };
  await almacen.intercambiarHuecos(a, b);
  return { ok: true };
}
