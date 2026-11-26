// Puertas que ya se han abierto en este móvil (solo es decoración: el bloqueo real está en el servidor).
const CLAVE = "puertas-vistas";

export function leerVistas(): number[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) || "[]");
  } catch {
    return [];
  }
}

export function marcarVista(dia: number) {
  try {
    const v = new Set(leerVistas());
    v.add(dia);
    localStorage.setItem(CLAVE, JSON.stringify([...v]));
  } catch {}
}
