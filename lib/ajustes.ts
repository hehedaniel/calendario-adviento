import type { Apertura } from "./tipos";

const ROTACION: Apertura[] = ["regalo", "rasca", "sobre", "hielo", "telon"];

/** La apertura que toca para una puerta: la elegida, o una que va rotando para no repetir. */
export function aperturaDe(dia: number, elegida?: Apertura): Exclude<Apertura, "auto"> {
  if (elegida && elegida !== "auto") return elegida;
  if (dia === 24) return "regalo";
  return ROTACION[(dia - 1) % ROTACION.length] as Exclude<Apertura, "auto">;
}
