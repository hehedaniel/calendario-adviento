import "server-only";
import { ANIO, ZONA } from "./config";
import { DIA_SECRETO } from "./secreta-dia";

/** Diferencia (ms) entre la hora local de `zona` y UTC en el instante `t`. */
function desfase(zona: string, t: number): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(t));
  const v = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value);
  const comoUtc = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second"));
  return comoUtc - Math.floor(t / 1000) * 1000;
}

/** Instante (ms) en que son las hh:mm del día dado en la zona horaria dada. */
export function instanteLocal(anio: number, mes: number, dia: number, hora = 0, minuto = 0, zona = ZONA): number {
  const base = Date.UTC(anio, mes - 1, dia, hora, minuto);
  let t = base - desfase(zona, base);
  t = base - desfase(zona, t); // segunda pasada por si cae en cambio de hora
  return t;
}

/** Cuándo se abre la puerta N: el N de diciembre a las 00:00. */
export function aperturaPuerta(dia: number): number {
  return instanteLocal(ANIO, 12, dia);
}

/** Desde el 7 de enero la portada da las gracias por las 24 puertas (todas siguen abiertas para siempre). */
export function finCalendario(): number {
  return instanteLocal(ANIO + 1, 1, 7);
}

function fechaSimulada(): number | null {
  // Solo existe en `next dev`. En producción NODE_ENV es "production" y esto no se ejecuta nunca.
  if (process.env.NODE_ENV !== "development") return null;
  const valor = process.env.FECHA_SIMULADA?.trim();
  if (!valor) return null;
  const m = valor.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
  if (!m) return null;
  return instanteLocal(+m[1], +m[2], +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
}

/** La hora del servidor. Es la única fuente de verdad: la del móvil no cuenta. */
export function ahora(): number {
  return fechaSimulada() ?? Date.now();
}

export type Estado = "abierta" | "futura" | "terminado";

// Ya no hay cierre: una vez abierta, una puerta se queda abierta para siempre (lo desbloquea la puerta secreta).
export function estadoPuerta(dia: number, t = ahora()): Estado {
  return t >= aperturaPuerta(dia) ? "abierta" : "futura";
}

export function esDiaValido(dia: number): boolean {
  return Number.isInteger(dia) && dia >= 1 && dia <= 24;
}

/** Días preparados: huecos 31-40 del almacén para montar un día antes de decidir en qué puerta va. */
export const BORRADORES = Array.from({ length: 10 }, (_, i) => 31 + i);
export const esBorrador = (dia: number) => BORRADORES.includes(dia);

/** Puertas que se pueden editar en el panel: las 24, la secreta y los días preparados. */
export function esDiaPanel(dia: number): boolean {
  return esDiaValido(dia) || dia === DIA_SECRETO || esBorrador(dia);
}

/** Se puede mover contenido entre días preparados y puertas que ella todavía no puede abrir. */
export const esMovible = (dia: number, t = ahora()) => esBorrador(dia) || (esDiaValido(dia) && estadoPuerta(dia, t) === "futura");

/** Desde Navidad se puede ver el álbum con todas las fotos (y se queda para siempre). */
export function albumDisponible(t = ahora()): boolean {
  return t >= instanteLocal(ANIO, 12, 25);
}
