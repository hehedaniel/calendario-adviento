// Compartido entre servidor y navegador.

export function nombreSeguro(original: string): string {
  const punto = original.lastIndexOf(".");
  const ext = punto > 0 ? original.slice(punto).toLowerCase() : "";
  const base = (punto > 0 ? original.slice(0, punto) : original)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "archivo"}${ext}`;
}

export const rutaNube = (dia: number, nombre = "") => `puertas/${String(dia).padStart(2, "0")}/${nombre}`;

/** En el panel (/config) el mapa, las pegatinas y la cartera enseñan todo: las 24 puertas y los días preparados. */
export const BASE_PANEL = "/config";
