import type { Apertura } from "./tipos";

// 14 aperturas para 23 días: no se repite ninguna hasta el día 15. La 24 siempre es el regalo.
const ROTACION: Apertura[] = [
  "regalo", "bola", "rasca", "calcetin", "sobre", "galleta", "hielo",
  "pergamino", "telon", "puzle", "vaho", "llave", "copo", "cascanueces",
];

/** La apertura que toca para una puerta: la elegida, o una que va rotando para no repetir. */
export function aperturaDe(dia: number, elegida?: Apertura): Exclude<Apertura, "auto"> {
  if (elegida && elegida !== "auto") return elegida;
  if (dia === 24) return "regalo";
  if (dia === 25) return "llave"; // la puerta secreta: con llave dorada
  return ROTACION[(dia - 1) % ROTACION.length] as Exclude<Apertura, "auto">;
}
