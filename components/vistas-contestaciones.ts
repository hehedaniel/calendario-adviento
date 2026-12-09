// Las contestaciones que ya ha leído en este aparato (por clave: si editas una, vuelve a salir como nueva).
const CLAVE = "contestaciones-leidas";

export function leerLeidas(base = ""): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE + base) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function marcarLeidas(claves: string[], base = ""): void {
  try {
    const todas = new Set([...leerLeidas(base), ...claves]);
    localStorage.setItem(CLAVE + base, JSON.stringify([...todas]));
  } catch {}
}
