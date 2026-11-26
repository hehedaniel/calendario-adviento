import type { Puerta } from "./tipos";

/** Las imágenes de una puerta (fotos y portadas de vídeo), para precargarlas. */
export function imagenesDe(puerta: Puerta): string[] {
  return puerta.bloques.flatMap((b) =>
    b.tipo === "foto" ? [b.archivo] : b.tipo === "fotos" ? b.archivos : b.tipo === "video" && b.poster ? [b.poster] : [],
  );
}
