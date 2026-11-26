import "server-only";

export const ANIO = Number(process.env.CALENDARIO_ANIO) || 2026;
export const ZONA = process.env.ZONA_HORARIA || "Europe/Madrid";
export const NOMBRE = process.env.NOMBRE || "mi amor";
export const PIN = (process.env.PIN || "").trim();
export const SECRETO = process.env.SECRETO_SESION || "";
export const TOTAL_PUERTAS = 24;
