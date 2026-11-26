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
}

export function borrarVistas(base = "") {
  try {
    localStorage.removeItem(clave(base));
  } catch {}
}
