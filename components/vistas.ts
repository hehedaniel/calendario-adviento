// Puertas que ya se han abierto en este móvil (solo es decoración: el bloqueo real está en el servidor).
// La demo usa su propia clave para no mezclarse con el calendario de verdad.
const clave = (base: string) => (base ? `puertas-vistas${base.replace(/\//g, "-")}` : "puertas-vistas");

export function leerVistas(base = ""): number[] {
  try {
    return JSON.parse(localStorage.getItem(clave(base)) || "[]");
  } catch {
    return [];
  }
}

export function marcarVista(dia: number, base = "") {
  try {
    const v = new Set(leerVistas(base));
    v.add(dia);
    localStorage.setItem(clave(base), JSON.stringify([...v]));
  } catch {}
  if (dia >= 1 && dia <= 24) apuntarDiaRacha(base);
}

/* ---- Racha: los días (en hora de España) en los que se ha abierto alguna puerta ---- */

export const ZONA_RACHA = "Europe/Madrid";
const claveRacha = (base: string) => (base ? `racha-dias${base.replace(/\//g, "-")}` : "racha-dias");

/** "2026-12-03" para el instante t, en hora de España. */
export const fechaRacha = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_RACHA }).format(new Date(t));

export function leerDiasRacha(base = ""): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(claveRacha(base)) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function apuntarDiaRacha(base: string) {
  try {
    const dias = new Set(leerDiasRacha(base));
    dias.add(fechaRacha(Date.now()));
    localStorage.setItem(claveRacha(base), JSON.stringify([...dias].sort()));
  } catch {}
}

export function borrarVistas(base = "") {
  try {
    localStorage.removeItem(clave(base));
    localStorage.removeItem(claveRacha(base));
  } catch {}
}
