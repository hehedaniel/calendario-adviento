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
  /** Puerta sorpresa: en vez de la apertura, hay que superar esto. Las respuestas nunca salen del servidor. */
  reto?: Reto;
}

export const TIPOS_RETO = ["pregunta", "opciones", "memoria"] as const;

export type Reto =
  /** Pregunta de respuesta libre. Vale cualquiera de `respuestas` (sin importar mayúsculas, tildes ni signos). */
  | { tipo: "pregunta"; pregunta: string; respuestas: string[]; pista?: string; intentos?: number }
  /** Pregunta con varias opciones; `correcta` es la posición de la buena (empezando en 0). */
  | { tipo: "opciones"; pregunta: string; opciones: string[]; correcta: number; pista?: string; intentos?: number }
  /** Minijuego de parejas. */
  | { tipo: "memoria" };

/** Lo que sí puede ver el navegador de un reto: sin respuestas. */
export type RetoPublico =
  | { tipo: "pregunta"; pregunta: string; pista?: string; intentos: number }
  | { tipo: "opciones"; pregunta: string; opciones: string[]; pista?: string; intentos: number }
  | { tipo: "memoria" };

/** Lo que llega al navegador por cada puerta en la cuadrícula: nada de contenido. */
export interface PuertaResumen {
  dia: number;
  abierta: boolean;
  apertura: number;
}
