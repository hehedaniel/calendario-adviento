import path from "node:path";

export const CARPETA_CONTENIDO = path.join(process.cwd(), "content");
export const dosCifras = (dia: number) => String(dia).padStart(2, "0");
