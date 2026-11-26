// Tipos del contenido de una puerta (content/NN/puerta.json)

export type Bloque =
  | { tipo: "foto"; archivo: string; pie?: string }
  | { tipo: "fotos"; archivos: string[]; pie?: string }
  | { tipo: "carta"; texto: string; firma?: string }
  | { tipo: "audio"; archivo: string; titulo?: string }
  | { tipo: "video"; archivo?: string; youtube?: string; poster?: string; titulo?: string }
  | { tipo: "vale"; texto: string; detalle?: string }
  | { tipo: "cancion"; url: string; texto?: string }
  | { tipo: "texto"; texto: string };

export const APERTURAS = [
  "auto",
  "regalo",
  "rasca",
  "sobre",
  "hielo",
  "telon",
  "bola",
  "vaho",
  "calcetin",
  "galleta",
  "pergamino",
  "puzle",
  "copo",
  "llave",
  "cascanueces",
  "nada",
] as const;
export type Apertura = (typeof APERTURAS)[number];

export const TEMAS = ["clasico", "nordico", "noche", "kraft"] as const;
export type Tema = (typeof TEMAS)[number];

export interface Ajustes {
  tema: Tema;
  obligarOrden: boolean;
  efectos: { nieve: boolean; luces: boolean; destellos: boolean };
}

export interface Puerta {
  titulo: string;
  /** Cómo se destapa el contenido la primera vez. "auto" va rotando según el día. */
  apertura?: Apertura;
  subtitulo?: string;
  bloques: Bloque[];
}

/** Lo que llega al navegador por cada puerta en la cuadrícula: nada de contenido. */
export interface PuertaResumen {
  dia: number;
  abierta: boolean;
  apertura: number;
}
